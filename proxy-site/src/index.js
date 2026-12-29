// Private web proxy: Scramjet (in the browser) + Wisp (on this server), behind one shared password.
import { createServer, request as httpRequest } from "node:http";
import { request as httpsRequest } from "node:https";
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
import { AD_HOSTS, isAdHost } from "./ad-hosts.js";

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
fastify.register(fastifyStatic, { root: publicPath, decorateReply: true, maxAge: 0, ...pre }); // always revalidate, so fixes reach phones at once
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
// The ad list for the service worker (public/sw.js loads it with importScripts). One list, kept in src/ad-hosts.js.
const adblockScript = `self.MAAVAR_AD_HOSTS = ${JSON.stringify(AD_HOSTS)};\n`;
fastify.get("/adblock.js", (req, reply) => reply.header("Cache-Control", "no-cache").type("text/javascript; charset=utf-8").send(adblockScript));
fastify.get("/api/ping", async (req, reply) => reply.header("Cache-Control", "no-store").send({ t: Date.now() }));

// ───── Backup path for media that skips the service worker ─────
// iPhone's built-in video player (HLS) and some download requests ask the server for /scramjet/<code>
// directly instead of going through the service worker. For those (media and files only, never pages)
// the server fetches the file itself, keeping the same SSRF guard, and rewrites HLS playlists so every
// segment comes back through here too.
const XOR = (s) => {
	let o = "";
	for (let i = 0; i < s.length; i++) o += String.fromCharCode(s.charCodeAt(i) ^ ((i % 7) + 3));
	return o;
};
function decodeTarget(code) {
	try {
		const url = new URL(XOR(Buffer.from(code, "base64url").toString("utf8")));
		return url.protocol === "https:" || url.protocol === "http:" ? url : null;
	} catch {
		return null;
	}
}
const encodeTarget = (url) => Buffer.from(XOR(String(url)), "utf8").toString("base64url");
function guardedLookup(hostname, options, cb) {
	safeLookup(hostname).then(
		(address) => {
			const family = isIP(address);
			options && options.all ? cb(null, [{ address, family }]) : cb(null, address, family);
		},
		(err) => cb(err)
	);
}
function fetchUpstream(url, req, hops = 0) {
	return new Promise((resolve, reject) => {
		if (isIP(url.hostname.replace(/^\[|\]$/g, ""))) return reject(new Error("direct ip"));
		const headers = { "user-agent": req.headers["user-agent"] || "Mozilla/5.0", accept: req.headers.accept || "*/*" };
		if (req.headers.range) headers.range = req.headers.range;
		const r = (url.protocol === "https:" ? httpsRequest : httpRequest)(
			url,
			{ method: req.method === "HEAD" ? "HEAD" : "GET", headers, lookup: guardedLookup, timeout: 20_000 },
			(res) => {
				if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location && hops < 5) {
					res.resume();
					try {
						return resolve(fetchUpstream(new URL(res.headers.location, url), req, hops + 1));
					} catch (e) {
						return reject(e);
					}
				}
				resolve({ res, url });
			}
		);
		r.on("timeout", () => r.destroy(new Error("timeout")));
		r.on("error", reject);
		r.end();
	});
}
const isPlaylist = (type, url) => /mpegurl/i.test(type || "") || /\.m3u8$/i.test(url.pathname);
function rewritePlaylist(text, base) {
	const wrap = (u) => "/scramjet/" + encodeTarget(new URL(u, base));
	return text
		.split(/\r?\n/)
		.map((line) => {
			const t = line.trim();
			if (!t) return line;
			if (t.startsWith("#")) return line.replace(/URI="([^"]+)"/g, (_, u) => `URI="${wrap(u)}"`);
			return wrap(t);
		})
		.join("\n");
}
fastify.route({
	method: ["GET", "HEAD"],
	url: "/scramjet/*",
	handler: async (req, reply) => {
		const target = decodeTarget(String(req.params["*"] || "").split("/")[0]);
		if (!target) return reply.code(400).type("text/plain").send("400");
		// Ads that reach us here (video ads played by the phone's own player) get nothing.
		if (isAdHost(target.hostname) && !/(?:^|;\s*)adblock=off(?:;|$)/.test(req.headers.cookie || "")) return reply.code(204).header("Cache-Control", "no-store").send();
		let up;
		try {
			up = await fetchUpstream(target, req);
		} catch {
			return reply.code(502).type("text/plain").send("502");
		}
		const { res, url } = up;
		const type = res.headers["content-type"] || "";
		if (/text\/html/i.test(type)) {
			res.resume();
			return reply.redirect("/#go=" + encodeURIComponent(req.url.slice(10)));
		}
		reply.header("Cache-Control", "no-store");
		if (isPlaylist(type, url) && req.method === "GET") {
			let body = "";
			res.setEncoding("utf8");
			for await (const chunk of res) {
				body += chunk;
				if (body.length > 2_000_000) break;
			}
			return reply.code(res.statusCode).type("application/vnd.apple.mpegurl").send(rewritePlaylist(body, url));
		}
		for (const h of ["content-type", "content-length", "content-range", "accept-ranges", "last-modified", "etag"]) {
			if (res.headers[h]) reply.header(h, res.headers[h]);
		}
		reply.header("Cross-Origin-Resource-Policy", "same-origin");
		return reply.code(res.statusCode).send(res);
	},
});

fastify.get("/healthz", (req, reply) => reply.send("ok"));
fastify.setNotFoundHandler((req, reply) => reply.code(404).type("text/plain").send("404"));

for (const sig of ["SIGINT", "SIGTERM"]) process.on(sig, () => fastify.close().then(() => process.exit(0)));

const port = parseInt(process.env.PORT || "8080", 10);
fastify.listen({ port, host: "0.0.0.0" }).then(() => console.log(`Listening on ${port}`));

