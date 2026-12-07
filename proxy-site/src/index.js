// Private web proxy: Scramjet (in the browser) + Wisp (on this server), behind one shared password.
import { createServer } from "node:http";
import { lookup } from "node:dns/promises";
import { BlockList, isIP } from "node:net";
import { createHmac, timingSafeEqual } from "node:crypto";
import { fileURLToPath } from "node:url";
import { server as wisp, logging } from "@mercuryworkshop/wisp-js/server";
import Fastify from "fastify";
import fastifyStatic from "@fastify/static";
import { scramjetPath } from "@mercuryworkshop/scramjet/path";
import { libcurlPath } from "@mercuryworkshop/libcurl-transport";
import { baremuxPath } from "@mercuryworkshop/bare-mux/node";

const PASSWORD = process.env.PROXY_PASSWORD || "";
if (!PASSWORD) {
	console.error("PROXY_PASSWORD is not set. Refusing to start an open proxy.");
	process.exit(1);
}
// The cookie proves the password was entered. Changing PROXY_PASSWORD logs everyone out.
const SECRET = process.env.SESSION_SECRET || PASSWORD;
const COOKIE = "door";
const MAX_AGE = 60 * 60 * 24 * 90; // 90 days
const token = createHmac("sha256", SECRET).update("door:" + PASSWORD).digest("base64url");

function hasAccess(cookieHeader = "") {
	for (const part of cookieHeader.split(";")) {
		const [k, ...v] = part.trim().split("=");
		if (k === COOKIE) {
			const a = Buffer.from(v.join("="));
			const b = Buffer.from(token);
			return a.length === b.length && timingSafeEqual(a, b);
		}
	}
	return false;
}

function passwordMatches(input) {
	const a = createHmac("sha256", SECRET).update(String(input)).digest();
	const b = createHmac("sha256", SECRET).update(PASSWORD).digest();
	return timingSafeEqual(a, b);
}

// Slow down password guessing: 8 wrong tries per IP per 15 minutes.
const tries = new Map();
let globalFails = { start: Date.now(), count: 0 };
function tooManyTries(ip) {
	const now = Date.now();
	if (now - globalFails.start > 15 * 60_000) globalFails = { start: now, count: 0 };
	if (globalFails.count >= 60) return true; // someone is guessing from many addresses

	const t = tries.get(ip);
	if (!t || now - t.start > 15 * 60_000) return false;
	return t.count >= 8;
}
function recordFailure(ip) {
	const now = Date.now();
	globalFails.count++;
	const t = tries.get(ip);
	if (!t || now - t.start > 15 * 60_000) tries.set(ip, { start: now, count: 1 });
	else t.count++;
}
setInterval(() => {
	const now = Date.now();
	for (const [ip, t] of tries) if (now - t.start > 15 * 60_000) tries.delete(ip);
}, 5 * 60_000).unref();

logging.set_level(logging.NONE);
// Never let a proxied site reach the server's own network (SSRF).
// The check lives inside the DNS step itself, so the address that is checked is the address
// that is connected to (a site cannot swap its DNS answer between the check and the connect).
const blocked = new BlockList();
for (const [net, bits] of [
	["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8], ["169.254.0.0", 16],
	["172.16.0.0", 12], ["192.0.0.0", 24], ["192.168.0.0", 16], ["198.18.0.0", 15], ["224.0.0.0", 3],
]) blocked.addSubnet(net, bits, "ipv4");
for (const [net, bits] of [["::", 127], ["fc00::", 7], ["fe80::", 10], ["ff00::", 8]]) blocked.addSubnet(net, bits, "ipv6");
function isBlockedIp(ip) {
	const v = isIP(ip);
	if (!v) return true;
	const mapped = v === 6 && ip.toLowerCase().startsWith("::ffff:") ? ip.slice(7) : null;
	if (mapped && isIP(mapped) === 4) return blocked.check(mapped, "ipv4");
	return blocked.check(ip, v === 4 ? "ipv4" : "ipv6");
}
async function safeLookup(hostname) {
	const { address } = await lookup(hostname, { verbatim: true });
	if (isBlockedIp(address)) throw new Error("blocked address");
	return address;
}

Object.assign(wisp.options, {
	allow_udp_streams: false,
	allow_private_ips: false,
	allow_loopback_ips: false,
	allow_direct_ip: false, // only names, so every connection goes through safeLookup
	port_blacklist: [25, 465, 587], // no sending e-mail through us
	dns_method: safeLookup,
	dns_ttl: 60_000,
});

const publicPath = fileURLToPath(new URL("../public/", import.meta.url));
const fontDir = (name) => fileURLToPath(new URL(`../node_modules/@fontsource-variable/${name}/files/`, import.meta.url));

const fastify = Fastify({
	trustProxy: 1, // Render puts one proxy in front of us; a client cannot fake its own IP
	bodyLimit: 4096,
	serverFactory: (handler) =>
		createServer()
			.on("request", (req, res) => {
				res.setHeader("Cross-Origin-Opener-Policy", "same-origin");
				res.setHeader("Cross-Origin-Embedder-Policy", "require-corp");
				res.setHeader("Referrer-Policy", "no-referrer");
				res.setHeader("X-Robots-Tag", "noindex, nofollow");
				handler(req, res);
			})
			.on("upgrade", (req, socket, head) => {
				if (req.url === "/wisp/" && hasAccess(req.headers.cookie)) wisp.routeRequest(req, socket, head);
				else socket.destroy();
			}),
});

fastify.addContentTypeParser("application/x-www-form-urlencoded", { parseAs: "string" }, (req, body, done) => {
	done(null, Object.fromEntries(new URLSearchParams(body)));
});

// Everything except the login page and its assets needs the cookie.
const OPEN = new Set(["/login", "/login.html", "/style.css", "/map.js", "/land.json", "/robots.txt", "/favicon.svg", "/healthz"]);
fastify.addHook("onRequest", async (req, reply) => {
	const path = req.url.split("?")[0];
	if (OPEN.has(path) || path.startsWith("/fonts/")) return;
	if (hasAccess(req.headers.cookie)) return;
	if (req.method === "GET" && (path === "/" || path.endsWith(".html"))) return reply.redirect("/login");
	return reply.code(401).type("text/plain").send("401");
});

fastify.get("/login", (req, reply) => {
	if (hasAccess(req.headers.cookie)) return reply.redirect("/");
	return reply.sendFile("login.html");
});

fastify.post("/login", (req, reply) => {
	const ip = req.ip;
	if (tooManyTries(ip)) return reply.redirect("/login?e=wait", 303);
	if (!passwordMatches(req.body?.password ?? "")) {
		recordFailure(ip);
		return reply.redirect("/login?e=wrong", 303);
	}
	tries.delete(ip);
	const secure = req.protocol === "https" ? "; Secure" : "";
	reply.header("Set-Cookie", `${COOKIE}=${token}; Path=/; Max-Age=${MAX_AGE}; HttpOnly; SameSite=Strict${secure}`);
	return reply.redirect("/", 303);
});

fastify.post("/logout", (req, reply) => {
	reply.header("Set-Cookie", `${COOKIE}=; Path=/; Max-Age=0; HttpOnly; SameSite=Strict`);
	return reply.redirect("/login", 303);
});

const pre = { preCompressed: true };
fastify.register(fastifyStatic, { root: publicPath, decorateReply: true, maxAge: "1h", ...pre });
fastify.register(fastifyStatic, { root: scramjetPath, prefix: "/scram/", decorateReply: false, maxAge: "7d", ...pre });
fastify.register(fastifyStatic, { root: libcurlPath, prefix: "/libcurl/", decorateReply: false, maxAge: "7d", ...pre });
fastify.register(fastifyStatic, { root: baremuxPath, prefix: "/baremux/", decorateReply: false, maxAge: "7d", ...pre });
for (const name of ["frank-ruhl-libre", "assistant", "geist-mono"]) {
	fastify.register(fastifyStatic, { root: fontDir(name), prefix: `/fonts/${name}/`, decorateReply: false, maxAge: "30d", immutable: true });
}

// Real numbers for the interface: where traffic leaves from, where the visitor is, where a site lives.
// Lookups go to ip-api.com from this server (free, no key). Results are cached and never logged.
const geoCache = new Map();
async function geo(ip) {
	const key = ip || "self";
	const hit = geoCache.get(key);
	if (hit && Date.now() - hit.t < 6 * 3600_000) return hit.v;
	let v = null;
	try {
		const res = await fetch(`http://ip-api.com/json/${ip || ""}?fields=status,country,countryCode,city,lat,lon,query`, {
			signal: AbortSignal.timeout(3000),
		});
		const j = await res.json();
		if (j.status === "success") v = { ip: j.query, city: j.city, country: j.country, cc: j.countryCode, lat: j.lat, lon: j.lon };
	} catch {}
	if (v || !hit) geoCache.set(key, { t: Date.now(), v });
	if (geoCache.size > 2000) geoCache.delete(geoCache.keys().next().value);
	return v;
}
const startedAt = Date.now();
fastify.get("/api/status", async (req) => {
	const [exit, you] = await Promise.all([geo(null), isBlockedIp(req.ip) ? null : geo(req.ip)]);
	return { exit, you, uptime: Math.round((Date.now() - startedAt) / 1000) };
});
fastify.get("/api/locate", async (req, reply) => {
	const host = String(req.query.host || "").toLowerCase();
	if (!/^[a-z0-9.-]{1,253}$/.test(host) || !host.includes(".")) return reply.code(400).send({ error: "host" });
	try {
		return { host, ...(await geo(await safeLookup(host))) };
	} catch {
		return reply.code(404).send({ error: "lookup" });
	}
});
fastify.get("/api/ping", async (req, reply) => reply.header("Cache-Control", "no-store").send({ t: Date.now() }));

fastify.get("/healthz", (req, reply) => reply.send("ok"));
fastify.setNotFoundHandler((req, reply) => reply.code(404).type("text/plain").send("404"));

for (const sig of ["SIGINT", "SIGTERM"]) process.on(sig, () => fastify.close().then(() => process.exit(0)));

const port = parseInt(process.env.PORT || "8080", 10);
fastify.listen({ port, host: "0.0.0.0" }).then(() => console.log(`Listening on ${port}`));

