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

## 2026-12-08: status for the next session
- **Live:** https://maavar.onrender.com (the one Leivi uses; NetSpark does not block it) and
  https://maavar-proxy.onrender.com. Render ids: `maavar` srv-dcba8hu7bikc73d1bis0,
  `maavar-proxy` srv-dcb7smbrjlhs73cbd55g. Both auto-deploy from `main`.
- **Password:** set in Render env `PROXY_PASSWORD` on both services (Leivi knows it; never commit it).
  He cancelled making it ignore case/spaces: do not add that.
- **YouTube fix (commits ff9fafe, 9132d30):** error was `"...#searching" cannot be parsed as a URL`.
  The codec `decode` in `public/app.js` now keeps a `#`/`?` tail after the scrambled code. Verified in
  Chromium: `/scramjet/a3BxdnQyJixpK39ofX12ZmAoZGdkLDt3Zzpl#searching` -> `https://m.youtube.com/?ra=m#searching`
  (test `scramjet.decodeUrl` with a full URL incl. origin). Public files now max-age 0 and loaded with
  `?v=3`: **bump `?v=` in index.html and login.html on every change to style.css / map.js / app.js**
  (iPhone Safari caches hard). If the phone still shows an old error: Settings -> Apps -> Safari ->
  Advanced -> Website Data -> delete "maavar".
- **Waiting on Leivi:** whether YouTube + video now play on his iPhone after the refresh.
- **Open decision: keep it awake** (free Render sleeps after 15 min). Options sent to him, no choice yet:
  1) Render awake at set hours, e.g. 08:00-02:00 (recommended; free plan = 750 hours/month for the whole
     workspace, shared with Aribot); 2) Render 24/7 (eats the hours, Aribot may stop at month end);
  3) Oracle Cloud Always Free (needs his signup with a card). Vercel cannot run it (no websocket/Wisp).
  Build nothing until he picks.
- **Open:** keep both Render services or delete `maavar-proxy`: only with his explicit approval.
- Testing note: this container has no outbound TCP, so local proxy runs show an SSL connect error; test
  real browsing on the live site.

## 2026-12-08 (2): site names out of Safari history; bunny.net check
- Pages that try to open as their own tab (new-tab links, pop-ups) loaded the site at the top level, so
  Safari saved the site's own title (video names) in its history. Now `public/sw.js` answers any top-level
  navigation to `/scramjet/<code>` with a redirect to `/#go=<code>`; `app.js` clears the address to `/` and
  opens the page inside the frame. The server fallback does the same for HTML. Tab title stays "המעבר".
  Checked in Chromium locally. Asset version is now `?v=4`.
- Sites behind bunny.net Shield ("Hold tight") do not pass in the proxy. Found locally: the challenge's
  argon2 workers run, but bunny keeps rejecting the answer and loops; Scramjet also lost the cookies of the
  very first challenge response. Not fixed: further testing meant disguising the test browser, which was
  refused. On the phone it stalls at "..." (workers never report). Treat as a known limit for now.

## 2026-12-29: ad blocking (Leivi asked "אפשר להוסיף ל-maavar חוסם פרסומות?")
- List of ad, pop-up and ad-tracking networks: `src/ad-hosts.js` (94 domains, subdomains match too).
  The server sends it to the service worker as `/adblock.js` (behind the password).
- `public/sw.js` decodes the real host from every `/scramjet/<code>` request. Ad hosts get an empty answer
  that fits the request (empty script/css, 1x1 gif, blank page for ad frames, 204 for the rest). A pop-up or
  pop-under to an ad host gets 204, so it neither opens nor replaces the site in the frame.
- The server's media path (`/scramjet/*` in `src/index.js`) also answers 204 for ad hosts, unless the
  cookie `adblock=off` is set.
- Switch: shield button in the rail (green = on, grey with a slash = off), with a counter of ads stopped
  on the current visit. Tapping it reloads the page. The choice lives in localStorage `maavar.adblock`,
  the `maavar-settings` cache (read by the SW), and the `adblock` cookie (read by the server). On by default.
- Known limits: YouTube's own ads come from youtube.com itself and are not blocked; no element hiding, so
  an empty ad box can stay on the page. Google's video-ad SDK (imasdk.googleapis.com) is left alone on
  purpose, because some players do not start without it.
- Tested here: the SW logic in node (vm with mocks) and the server routes with curl. No browser in this
  container, so the real check is on the live site.
- Asset version is now `?v=5`.
