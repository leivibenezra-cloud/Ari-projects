"use strict";

const SEARCH = "https://duckduckgo.com/?q=%s";
const RECENT_KEY = "maavar.recent.v2";
const RECENT_MAX = 12;

const $ = (id) => document.getElementById(id);
const homeView = $("home-view");
const browseView = $("browse-view");
const form = $("go");
const address = $("address");
const cta = $("cta");
const error = $("error");

/* ───── Route map with real places ───── */
const map = createRouteMap($("map"), { anchorX: 0.32, anchorY: 0.42 });
const route = { you: null, exit: null, site: null };
const regionName = new Intl.DisplayNames(["he"], { type: "region" });
function country(g) {
	try {
		return g.cc ? regionName.of(g.cc) : g.country;
	} catch {
		return g.country || "";
	}
}
function placeLabel(g) {
	if (!g) return "";
	return g.city || g.country || "";
}
function drawRoute() {
	const nodes = [];
	if (route.you) nodes.push({ ...route.you, kind: "you", label: "כאן", sub: placeLabel(route.you) });
	if (route.exit) nodes.push({ ...route.exit, kind: "exit", label: "יציאה", sub: route.exit.ip });
	if (route.site) nodes.push({ ...route.site, kind: "site", label: route.site.host, sub: placeLabel(route.site) });
	map.setRoute(nodes);
}

/* ───── Engine (Scramjet in a service worker, Wisp over a websocket) ───── */
const { ScramjetController } = $scramjetLoadController();
const scramjet = new ScramjetController({
	files: { wasm: "/scram/scramjet.wasm.wasm", all: "/scram/scramjet.all.js", sync: "/scram/scramjet.sync.js" },
	// Scramble the real address inside our URLs, so the site's name never appears in the address bar,
	// history, or anything on the phone that reads URLs. Same scheme as decodeTarget() in src/index.js.
	// These functions are sent to the service worker as text: they must not use anything from outside.
	codec: {
		encode: (s) => {
			if (!s) return s;
			let o = "";
			for (let i = 0; i < s.length; i++) o += String.fromCharCode(s.charCodeAt(i) ^ ((i % 7) + 3));
			return btoa(unescape(encodeURIComponent(o))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
		},
		decode: (s) => {
			if (!s) return s;
			// Sites add "#..." or "?..." after our code (YouTube adds #searching): decode the code, keep the tail.
			const cut = s.search(/[?#]/);
			const code = cut < 0 ? s : s.slice(0, cut);
			let tail = cut < 0 ? "" : s.slice(cut);
			try {
				const b = code.replace(/-/g, "+").replace(/_/g, "/");
				const t = decodeURIComponent(escape(atob(b + "===".slice((b.length + 3) % 4))));
				let o = "";
				for (let i = 0; i < t.length; i++) o += String.fromCharCode(t.charCodeAt(i) ^ ((i % 7) + 3));
				if (tail.startsWith("#")) o = o.split("#")[0];
				else if (tail.startsWith("?") && o.includes("?")) tail = "&" + tail.slice(1);
				return o + tail;
			} catch {
				return s;
			}
		},
	},
});
scramjet.init();
const connection = new BareMux.BareMuxConnection("/baremux/worker.js");
let frame = null;
let ready = null;

const status = $("status");
function setState(state, text) {
	status.dataset.state = state;
	$("status-text").textContent = text;
}

function setup() {
	if (ready) return ready;
	setState("connecting", "מתחבר");
	ready = (async () => {
		if (!navigator.serviceWorker) throw new Error("הדפדפן הזה לא תומך במעבר. אפשר לנסות בכרום, ספארי או פיירפוקס מעודכנים.");
		await navigator.serviceWorker.register("/sw.js");
		await navigator.serviceWorker.ready;
		const wisp = (location.protocol === "https:" ? "wss" : "ws") + "://" + location.host + "/wisp/";
		if ((await connection.getTransport()) !== "/libcurl/index.mjs") {
			await connection.setTransport("/libcurl/index.mjs", [{ websocket: wisp }]);
		}
		await saveAdblock();
		setState("ready", "מחובר");
	})();
	ready.catch(() => {
		ready = null;
		setState("error", "לא מחובר");
	});
	return ready;
}

/* ───── Ad blocking (the work happens in sw.js; this is the switch and the counter) ───── */
const ADBLOCK_KEY = "maavar.adblock";
const shield = $("shield");
let adblockOn = localStorage.getItem(ADBLOCK_KEY) !== "off";
let adsBlocked = 0;
function renderShield() {
	shield.setAttribute("aria-pressed", String(adblockOn));
	shield.classList.toggle("off", !adblockOn);
	$("shield-count").textContent = adblockOn && adsBlocked ? (adsBlocked > 99 ? "99+" : String(adsBlocked)) : "";
	const state = adblockOn ? (adsBlocked ? `פועל, נחסמו ${adsBlocked} פרסומות` : "פועל") : "כבוי";
	shield.setAttribute("aria-label", `חוסם פרסומות: ${state}`);
	shield.title = adblockOn ? "חוסם הפרסומות פועל. נגיעה מכבה אותו לאתר שלא עובד טוב." : "חוסם הפרסומות כבוי. נגיעה מפעילה אותו.";
}
// The service worker reads the choice from this cache (it cannot see localStorage); the server's
// media path reads the cookie.
async function saveAdblock() {
	try {
		localStorage.setItem(ADBLOCK_KEY, adblockOn ? "on" : "off");
	} catch {}
	document.cookie = `adblock=${adblockOn ? "on" : "off"}; Path=/; Max-Age=${60 * 60 * 24 * 365}; SameSite=Strict${location.protocol === "https:" ? "; Secure" : ""}`;
	try {
		await (await caches.open("maavar-settings")).put("/__adblock", new Response(adblockOn ? "on" : "off"));
	} catch {}
	try {
		const reg = await navigator.serviceWorker?.getRegistration("/");
		(reg?.active || navigator.serviceWorker?.controller)?.postMessage({ maavar: "adblock", on: adblockOn });
	} catch {}
}
navigator.serviceWorker?.addEventListener("message", (e) => {
	if (e.data?.maavar !== "ad-blocked" || browseView.hidden) return;
	adsBlocked++;
	renderShield();
});
shield.addEventListener("click", async () => {
	adblockOn = !adblockOn;
	adsBlocked = 0;
	renderShield();
	await saveAdblock();
	if (frame) {
		loading(true);
		frame.reload();
	}
});
renderShield();

/* ───── Real numbers: exit address, places, latency ───── */
async function loadStatus() {
	try {
		const r = await fetch("/api/status", { cache: "no-store" });
		if (r.status === 401) return location.assign("/login");
		const s = await r.json();
		route.exit = s.exit;
		route.you = s.you;
		if (s.exit) {
			$("exit-ip").textContent = s.exit.ip;
			$("copy-ip").disabled = false;
			$("exit-place").replaceChildren(
				Object.assign(document.createElement("bdi"), { textContent: s.exit.city || "" }),
				s.exit.city ? ", " : "",
				country(s.exit)
			);
			$("exit-coords").textContent = `${s.exit.lat.toFixed(2)}, ${s.exit.lon.toFixed(2)}`;
			const lede = $("lede");
			lede.replaceChildren(
				"האתרים שתפתח כאן יראו את ",
				Object.assign(document.createElement("bdi"), { textContent: s.exit.ip }),
				s.exit.city ? " ב־" : "",
				s.exit.city ? Object.assign(document.createElement("bdi"), { textContent: s.exit.city }) : "",
				", לא אותך."
			);
		} else {
			$("exit-place").textContent = "לא ידוע כרגע";
		}
		drawRoute();
	} catch {}
}

const samples = [];
async function ping() {
	if (document.visibilityState !== "visible") return;
	const t0 = performance.now();
	try {
		const r = await fetch("/api/ping", { cache: "no-store" });
		if (!r.ok) throw 0;
		await r.arrayBuffer();
	} catch {
		$("lat-now").textContent = "-";
		return;
	}
	const ms = Math.round(performance.now() - t0);
	samples.push(ms);
	if (samples.length > 24) samples.shift();
	const label = `${ms}ms`;
	$("lat-now").textContent = label;
	$("status-ms").textContent = label;
	$("rail-ms").textContent = label;
	const max = Math.max(...samples, 40);
	const pts = samples.map((v, i) => `${(i / 23) * 120},${28 - (v / max) * 24 - 2}`).join(" ");
	$("spark").querySelector("polyline").setAttribute("points", pts);
}

$("copy-ip").addEventListener("click", async (e) => {
	const btn = e.currentTarget;
	try {
		await navigator.clipboard.writeText($("exit-ip").textContent);
		btn.textContent = "הועתק";
		btn.classList.add("done");
		setTimeout(() => {
			btn.textContent = "העתקה";
			btn.classList.remove("done");
		}, 1600);
	} catch {
		btn.textContent = "לא הועתק";
	}
});

/* ───── Address input ───── */
function toUrl(input) {
	const text = input.trim();
	try {
		const u = new URL(text);
		if (u.protocol === "http:" || u.protocol === "https:") return u.toString();
	} catch {}
	if (!/\s/.test(text)) {
		try {
			const u = new URL("https://" + text);
			if (/\.[a-z]{2,}$/i.test(u.hostname)) return u.toString();
		} catch {}
	}
	return SEARCH.replace("%s", encodeURIComponent(text));
}
// Latin addresses read left to right; Hebrew searches right to left.
address.addEventListener("input", () => {
	address.classList.toggle("ltr", /^[a-z0-9]/i.test(address.value.trim()));
});

/* ───── Opening a site ───── */
async function locateSite(url) {
	let host;
	try {
		host = new URL(url).hostname;
	} catch {
		return;
	}
	if (route.site && route.site.host === host) return;
	try {
		const r = await fetch(`/api/locate?host=${encodeURIComponent(host)}`);
		if (!r.ok) throw 0;
		const g = await r.json();
		route.site = g.lat != null ? { ...g, host: host.replace(/^www\./, "") } : null;
	} catch {
		route.site = null;
	}
	drawRoute();
	$("hop-exit").textContent = route.exit?.city || "יציאה";
}

function showSite(url) {
	try {
		const u = new URL(url);
		$("hop-site").textContent = u.hostname.replace(/^www\./, "") + (u.pathname.length > 1 ? u.pathname : "");
	} catch {
		$("hop-site").textContent = "";
	}
}

function loading(on) {
	browseView.classList.toggle("busy", on);
	browseView.classList.toggle("done", !on);
	if (on) map.burst(4000);
	else map.calm();
}

async function open(url) {
	error.textContent = "";
	cta.classList.add("loading");
	map.burst(3000);
	locateSite(url);
	try {
		await setup();
	} catch (err) {
		cta.classList.remove("loading");
		error.textContent = err.message || "המעבר לא הצליח להתחבר לשרת. אפשר לרענן את הדף ולנסות שוב.";
		return;
	}
	if (!frame) {
		frame = scramjet.createFrame();
		frame.frame.id = "sj-frame";
		frame.frame.title = "האתר שנפתח";
		browseView.append(frame.frame);
		frame.addEventListener("urlchange", (e) => {
			showSite(e.url);
			remember(e.url);
			locateSite(e.url);
		});
		frame.frame.addEventListener("load", () => loading(false));
	}
	homeView.classList.add("leaving");
	await new Promise((r) => setTimeout(r, matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 200));
	browseView.hidden = false;
	homeView.hidden = true;
	map.pause(true);
	cta.classList.remove("loading");
	browseView.classList.add("shown");
	loading(true);
	showSite(url);
	remember(url);
	frame.go(url);
	history.pushState({ browsing: true }, "");
}

function goHome() {
	adsBlocked = 0;
	renderShield();
	if (frame) {
		frame.frame.remove();
		frame = null;
	}
	browseView.hidden = true;
	browseView.classList.remove("busy", "done", "shown");
	homeView.hidden = false;
	homeView.classList.remove("leaving");
	map.pause(false);
	address.value = "";
	address.classList.remove("ltr");
	renderRecent();
	window.scrollTo(0, 0);
}

$("home").addEventListener("click", () => {
	if (history.state?.browsing) history.back();
	else goHome();
});
$("back").addEventListener("click", () => frame?.back());
$("reload").addEventListener("click", () => {
	if (!frame) return;
	loading(true);
	frame.reload();
});
window.addEventListener("popstate", () => {
	if (!browseView.hidden) goHome();
});

form.addEventListener("submit", (e) => {
	e.preventDefault();
	if (!address.value.trim()) return address.focus();
	address.blur();
	open(toUrl(address.value));
});

/* ───── History: only on this device ───── */
function readRecent() {
	try {
		const v = JSON.parse(localStorage.getItem(RECENT_KEY));
		return Array.isArray(v) ? v : [];
	} catch {
		return [];
	}
}
function writeRecent(list) {
	try {
		localStorage.setItem(RECENT_KEY, JSON.stringify(list.slice(0, RECENT_MAX)));
	} catch {}
}
function remember(url) {
	let origin;
	try {
		const u = new URL(url);
		if (u.hostname.endsWith("duckduckgo.com") && u.searchParams.has("q")) return;
		origin = u.origin;
	} catch {
		return;
	}
	writeRecent([{ origin, at: Date.now() }, ...readRecent().filter((r) => r.origin !== origin)]);
}
const rtf = new Intl.RelativeTimeFormat("he", { numeric: "auto" });
function ago(t) {
	const s = (Date.now() - t) / 1000;
	if (s < 60) return "עכשיו";
	if (s < 3600) return rtf.format(-Math.round(s / 60), "minute");
	if (s < 86400) return rtf.format(-Math.round(s / 3600), "hour");
	return rtf.format(-Math.round(s / 86400), "day");
}
const short = (origin) => origin.replace(/^https?:\/\/(www\.)?/, "");
function renderRecent() {
	const list = readRecent();
	$("recent").replaceChildren(
		...list.map((r) => {
			const li = document.createElement("li");
			const btn = document.createElement("button");
			btn.type = "button";
			btn.className = "open";
			const host = document.createElement("bdi");
			host.className = "host";
			host.textContent = short(r.origin);
			const when = document.createElement("span");
			when.className = "when";
			when.textContent = ago(r.at);
			btn.append(host, when);
			btn.setAttribute("aria-label", `לפתוח את ${short(r.origin)}`);
			btn.addEventListener("click", () => open(r.origin));
			const del = document.createElement("button");
			del.type = "button";
			del.className = "remove";
			del.setAttribute("aria-label", `למחוק את ${short(r.origin)} מההיסטוריה`);
			del.innerHTML = '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>';
			del.addEventListener("click", () => {
				writeRecent(readRecent().filter((x) => x.origin !== r.origin));
				renderRecent();
			});
			li.append(btn, del);
			return li;
		})
	);
	$("recent-empty").hidden = list.length > 0;
	$("clear").hidden = list.length === 0;
	const again = $("again");
	if (list[0]) {
		again.hidden = false;
		again.replaceChildren("לחזור ל־", Object.assign(document.createElement("bdi"), { textContent: short(list[0].origin) }));
		again.onclick = () => open(list[0].origin);
	} else {
		again.hidden = true;
	}
}
$("clear").addEventListener("click", () => {
	writeRecent([]);
	renderRecent();
});

/* ───── Scroll reveal, once ───── */
const io = new IntersectionObserver(
	(entries) => {
		for (const e of entries) {
			if (e.isIntersecting) {
				e.target.classList.add("in");
				io.unobserve(e.target);
			}
		}
	},
	{ rootMargin: "0px 0px -10% 0px" }
);
document.querySelectorAll(".reveal").forEach((el) => io.observe(el));

/* ───── Start ───── */
renderRecent();
// A page that tried to open as its own tab arrives here as /#go=<code>: open it inside the frame,
// and clear the address so the history keeps only our own title and address.
if (location.hash.startsWith("#go=")) {
	const code = decodeURIComponent(location.hash.slice(4));
	history.replaceState(null, "", "/");
	let target = "";
	try {
		target = String(scramjet.decodeUrl(location.origin + "/scramjet/" + code));
	} catch {}
	if (/^https?:\/\//.test(target)) open(target);
}
requestAnimationFrame(() => requestAnimationFrame(() => document.body.classList.remove("intro")));
loadStatus();
setup().catch(() => {});
ping();
setInterval(ping, 5000);
document.addEventListener("visibilitychange", ping);
