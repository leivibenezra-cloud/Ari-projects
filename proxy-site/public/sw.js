importScripts("/scram/scramjet.all.js");

const { ScramjetServiceWorker } = $scramjetLoadWorker();
const scramjet = new ScramjetServiceWorker();

async function handleRequest(event) {
	const req = event.request;
	// A proxied page opened as its own tab (new-tab links, pop-ups, "open in new tab") would show the
	// site's own title, which Safari saves in its history. Send it back into our page instead, where the
	// tab title is always "המעבר" and the site runs inside the frame.
	if (req.mode === "navigate" && req.destination === "document") {
		const u = new URL(req.url);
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
