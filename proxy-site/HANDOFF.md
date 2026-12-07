# המעבר (proxy-site): handoff

Private web proxy for Leivi and friends, like CroxyProxy. Hebrew, RTL, phone first.

## How it works
- Engine: Scramjet 1.1.0 (service worker rewrites every site in the browser) + libcurl-transport
  (TLS runs inside the browser, so the server cannot read https traffic) + Wisp over a websocket
  (`/wisp/`, wisp-js 0.4). Pinned to the versions the official Scramjet-App demo uses.
- `src/index.js`: Fastify server. Shared password (`PROXY_PASSWORD` env, required) -> HttpOnly cookie
  `door` (90 days). Everything except /login, its assets and /healthz needs the cookie, the websocket too.
- Security (Sentry `security-review` skill, 2026-12-07): private/loopback addresses are blocked inside the
  DNS step itself (`safeLookup`), so DNS rebinding cannot reach Render's network; no direct IPs; no UDP;
  ports 25/465/587 blocked; login: 8 wrong tries per IP / 15 min plus 60 total.
- Real data endpoints (behind the password): `/api/status` (exit IP + place, visitor place),
  `/api/locate?host=` (where a site lives), `/api/ping`. Geo via ip-api.com (free, http), cached, not logged.
- `npm install` runs `scripts/precompress.mjs` (.br/.gz for the big engine files; served with preCompressed).
- `public/land.json`: 0.25° land bitmap for the map, built by `npm run build:map` (dev deps only).

## Design (2026-12-07, owner's "premium proxy platform" brief)
Route map as the hero: real places (you -> exit server -> site) on a dot map lit from the exit node.
Palette: ink green #04100e, hairlines, one accent sodium amber #ffb23e (CTA + moving data only).
Type: Frank Ruhl Libre (statements), Assistant (UI), Geist Mono (data). One entrance sequence;
the canvas loop runs only while visible and stops with reduced motion. Phone: rail at the bottom.

## Deploy
Render web service `maavar-proxy` (free, Frankfurt), branch `main`, build `cd proxy-site && npm ci --omit=dev`,
start `cd proxy-site && npm start`, env `PROXY_PASSWORD`. Free plan sleeps after 15 min idle
(first open ~1 min) and has a monthly bandwidth cap: video uses it fast.
Known: YouTube/Google may ask for a CAPTCHA from a datacenter IP (Scramjet README says so).

## 2026-12-07 (2): video fix
Owner: videos did not play with the phone's adult-content filter on.
- URLs are now scrambled (XOR + base64url codec in `public/app.js`, mirrored by `decodeTarget` in
  `src/index.js`), so site names never appear in our URLs for on-device URL filters to read.
- Server fallback `GET/HEAD /scramjet/<code>`: for requests that skip the service worker (iPhone's native
  HLS player, downloads). Media/files only (HTML -> redirect home), same SSRF guard via `lookup`,
  Range passed through, HLS playlists rewritten so segments also come back through the proxy.
  Not yet confirmed on the owner's phone.

## 2026-12-07 (3): second service
Owner's line is filtered by NetSpark (he has the code and can turn it off); NetSpark blocked
maavar-proxy.onrender.com. At his request, a second Render service `maavar` (https://maavar.onrender.com,
same code, branch, env and password) was created so he can test whether a neutral name changes anything.
Both services auto-deploy from `main`. Delete one only with Leivi's explicit approval.
