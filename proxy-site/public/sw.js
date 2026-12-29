importScripts("/scram/scramjet.all.js");
importScripts("/adblock.js");

const { ScramjetServiceWorker } = $scramjetLoadWorker();
const scramjet = new ScramjetServiceWorker();

/* ───── Ad blocking ─────
   Every request a proxied site makes reaches us as /scramjet/<code>. The code is the real address,
   scrambled (same scheme as the codec in app.js). If the real host is an ad network from
   /adblock.js, the site gets an empty answer and the ad never loads. On by default; the shield button
   in the rail turns it off, and app.js stores that choice in the "maavar-settings" cache for us. */
const AD_SET = new Set(self.MAAVAR_AD_HOSTS || []);
function isAdHost(host) {
	let h = String(host || "").toLowerCase().replace(/\.$/, "");
	while (h.includes(".")) {
		if (AD_SET.has(h)) return true;
		h = h.slice(h.indexOf(".") + 1);
	}
	return false;
}
function targetHost(pathname) {
	try {
		const code = pathname.slice(10).split(/[/?#]/)[0];
		const b = decodeURIComponent(code).replace(/-/g, "+").replace(/_/g, "/");
		const t = decodeURIComponent(escape(atob(b + "===".slice((b.length + 3) % 4))));
		let o = "";
		for (let i = 0; i < t.length; i++) o += String.fromCharCode(t.charCodeAt(i) ^ ((i % 7) + 3));
		return new URL(o).hostname;
	} catch {
		return "";
	}
}

let adblockOn = null;
async function adblockEnabled() {
	if (adblockOn === null) {
		try {
			const r = await (await caches.open("maavar-settings")).match("/__adblock");
			adblockOn = r ? (await r.text()) !== "off" : true;
		} catch {
			adblockOn = true;
		}
	}
	return adblockOn;
}
self.addEventListener("message", (event) => {
	if (event.data && event.data.maavar === "adblock") adblockOn = !!event.data.on;
});

// Tell our own page (not the proxied site) that an ad was stopped, so the shield can count it.
async function reportBlocked() {
	const list = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
	for (const c of list) if (c.frameType === "top-level") c.postMessage({ maavar: "ad-blocked" });
}

const GIF = Uint8Array.from(atob("R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7"), (c) => c.charCodeAt(0));
function emptyAnswer(req) {
	const headers = { "Cache-Control": "no-store" };
	switch (req.destination) {
		case "script":
			return new Response("", { headers: { ...headers, "Content-Type": "text/javascript" } });
		case "style":
			return new Response("", { headers: { ...headers, "Content-Type": "text/css" } });
		case "image":
			return new Response(GIF, { headers: { ...headers, "Content-Type": "image/gif" } });
		case "iframe":
		case "frame":
		case "document":
			return new Response("<!doctype html><title></title>", { headers: { ...headers, "Content-Type": "text/html" } });
		default:
			return new Response(null, { status: 204, headers });
	}
}

async function handleRequest(event) {
	const req = event.request;
	const u = new URL(req.url);
	if (u.origin === location.origin && u.pathname.startsWith("/scramjet/") && (await adblockEnabled()) && isAdHost(targetHost(u.pathname))) {
		event.waitUntil(reportBlocked());
		// A pop-up or pop-under that tries to open an ad as its own tab: answer "nothing here", so the
		// ad page never opens (and never replaces the site in our frame).
		if (req.mode === "navigate" && req.destination === "document") return new Response(null, { status: 204 });
		return emptyAnswer(req);
	}
	// A proxied page opened as its own tab (new-tab links, pop-ups, "open in new tab") would show the
	// site's own title, which Safari saves in its history. Send it back into our page instead, where the
	// tab title is always "המעבר" and the site runs inside the frame.
	if (req.mode === "navigate" && req.destination === "document") {
		if (u.pathname.startsWith("/scramjet/")) {
			return Response.redirect(new URL("/#go=" + encodeURIComponent(u.pathname.slice(10) + u.search), u.origin).href, 302);
		}
	}
	await scramjet.loadConfig();
	if (scramjet.route(event)) return scramjet.fetch(event);
	return fetch(event.request);
}

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));
self.addEventListener("fetch", (event) => event.respondWith(handleRequest(event)));
