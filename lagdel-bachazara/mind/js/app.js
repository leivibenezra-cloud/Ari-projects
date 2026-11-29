import * as api from "./api.js";
import { render } from "./md.js";
import { SHELVES, STARTERS } from "./topics.js";

/* ---------- helpers ---------- */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === "class") el.className = v;
    else if (k === "text") el.textContent = v;
    else if (k === "html") el.innerHTML = v; // only used with md.render output (escaped)
    else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? "" : v);
  }
  for (const kid of kids.flat()) if (kid != null && kid !== false) el.append(kid);
  return el;
}
const icon = (id) => {
  const s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  s.setAttribute("aria-hidden", "true");
  const u = document.createElementNS("http://www.w3.org/2000/svg", "use");
  u.setAttribute("href", "#" + id); s.append(u); return s;
};
let toastT;
function toast(msg) {
  const t = $("#toast"); t.textContent = msg; t.classList.add("is-on");
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("is-on"), 2800);
}
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const hasHebrew = (s) => /[֐-׿]/.test(s);

/* ---------- device storage (never sent anywhere) ---------- */
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } },
  del(k) { try { localStorage.removeItem(k); } catch { /* ignore */ } },
};
const SKEY = "mind_settings_v1", CKEY = "mind_convos_v1";
const settings = Object.assign({ theme: "auto", lang: "auto", mode: "simple", save: null, code: "" }, store.get(SKEY, {}));
const saveSettings = () => store.set(SKEY, settings);
function applyTheme() {
  if (settings.theme === "auto") delete document.documentElement.dataset.theme;
  else document.documentElement.dataset.theme = settings.theme;
}
applyTheme();
api.setAccessCode(settings.code);

const convos = () => (settings.save ? store.get(CKEY, []) : []);
function persist(c) {
  if (!settings.save || !c.messages.length) return;
  const list = store.get(CKEY, []).filter((x) => x.id !== c.id);
  list.unshift({ ...c, updated: Date.now() });
  if (!store.set(CKEY, list.slice(0, 100))) toast("אין מספיק מקום בדפדפן לשמור את השיחה.");
}

/* ---------- labels ---------- */
const TYPE_HE = {
  guideline: "הנחיה קלינית", "meta-analysis": "מטא־אנליזה", "systematic review": "סקירה שיטתית",
  "randomized trial": "ניסוי מבוקר", "clinical trial": "ניסוי קליני", review: "סקירה",
  preprint: "טרם עבר ביקורת עמיתים", study: "מחקר",
};
const LEVELS = {
  he: ["בקצרה", "מה ידוע היטב", "ראיות חזקות, לא סופיות", "מחקר מתפתח", "תיאוריות והשערות", "מה אפשר לעשות", "גבולות הידע"],
  en: ["In short", "Well established", "Strong but not conclusive", "Emerging research", "Theories and hypotheses", "What you can do", "Limits of the evidence"],
  es: ["En breve", "Bien establecido", "Evidencia sólida, no concluyente", "Investigación emergente", "Teorías e hipótesis", "Qué puedes hacer", "Límites de la evidencia"],
};
const LEVEL_KEYS = ["short", "established", "strong", "emerging", "theory", "practical", "limits"];
const levelMap = {};
for (const names of Object.values(LEVELS)) names.forEach((n, i) => (levelMap[n] = LEVEL_KEYS[i]));
const MODES = [["simple", "פשוט"], ["deep", "מעמיק"], ["research", "מה המחקרים מצאו"], ["practical", "מעשי"], ["academic", "אקדמי"]];
const CRISIS = {
  self_harm: "אם יש מחשבות לפגוע בעצמך, אתה לא צריך להתמודד עם זה לבד. ער\"ן, עזרה נפשית ראשונה, זמינים עכשיו, כל שעות היממה.",
  medical: "מה שתיארת עלול להיות מצב חירום רפואי. אל תחכה לתשובה כאן: התקשר עכשיו למד\"א או פנה למיון.",
};

/* ---------- views ---------- */
const VIEWS = ["chat", "library", "research", "saved", "settings"];
function show(view) {
  if (!VIEWS.includes(view)) view = "chat";
  for (const v of VIEWS) $("#v-" + v).hidden = v !== view;
  $$(".tabs a").forEach((a) => a.toggleAttribute("aria-current", a.dataset.view === view));
  $(".shell").dataset.view = view;
  $("#viewTitle").textContent = $("#v-" + view).dataset.title;
  if (view === "saved") renderSaved();
  if (view === "settings") renderSettings();
  if (view === "library" && !$("#shelf").childElementCount) renderShelf(SHELVES[0].id);
}
addEventListener("hashchange", () => show(location.hash.slice(1)));

/* ---------- source cards ---------- */
function sourceCard(s, n, msgId) {
  const ids = [s.pmid && `PMID ${s.pmid}`, s.doi && `DOI ${s.doi}`].filter(Boolean).join(" · ");
  const abs = s.abstract ? h("details", { class: "src__abs" }, h("summary", { text: "תקציר המאמר" }), h("p", { lang: "en", dir: "ltr", text: s.abstract })) : null;
  return h("article", { class: "src" + (s.preprint ? " src--pre" : ""), id: msgId ? `src-${msgId}-${n}` : null },
    h("div", { class: "src__top" },
      n != null ? h("span", { class: "src__n num", text: String(n) }) : null,
      h("span", { class: "badge badge--" + (s.type || "study").replace(/\s/g, "-"), text: TYPE_HE[s.type] || "מחקר" }),
      s.openAccess ? h("span", { class: "badge badge--oa", text: "גישה חופשית" }) : null),
    h("h4", { class: "src__title", lang: "en", dir: "ltr", text: s.title }),
    h("p", { class: "src__meta", lang: "en", dir: "ltr", text: [s.authors, s.journal, s.year].filter(Boolean).join(" · ") }),
    ids ? h("p", { class: "src__ids", dir: "ltr", text: ids }) : null,
    abs,
    h("a", { class: "src__link", href: s.url, target: "_blank", rel: "noopener" }, "למאמר המקורי", icon("i-ext")));
}
function medlineCard(m, n, msgId) {
  return h("article", { class: "src src--mlp", id: msgId ? `src-${msgId}-M${n}` : null },
    h("div", { class: "src__top" }, h("span", { class: "src__n num", text: "M" + n }), h("span", { class: "badge badge--mlp", text: "MedlinePlus · ספריית הרפואה של ארה\"ב" })),
    h("h4", { class: "src__title", lang: m.lang || "en", dir: "ltr", text: m.title }),
    h("details", { class: "src__abs" }, h("summary", { text: "הסיכום שלהם (באנגלית)" }), h("p", { lang: m.lang || "en", dir: "ltr", text: m.summary })),
    h("a", { class: "src__link", href: m.url, target: "_blank", rel: "noopener" }, "לעמוד ב־MedlinePlus", icon("i-ext")));
}
function crisisCard(kind) {
  return h("aside", { class: "crisis", role: "alert" },
    h("p", { text: CRISIS[kind] || CRISIS.self_harm }),
    h("div", { class: "crisis__calls" },
      kind === "medical" ? null : h("a", { class: "call", href: "tel:1201" }, icon("i-phone"), h("b", { class: "num", text: "1201" }), " ער\"ן"),
      h("a", { class: "call", href: "tel:101" }, icon("i-phone"), h("b", { class: "num", text: "101" }), " מד\"א")),
    h("p", { class: "crisis__small", text: "מחוץ לישראל: מספר החירום המקומי." }));
}

/* ---------- conversation ---------- */
let convo = { id: uid(), title: "", created: Date.now(), messages: [] };
let busy = false;
const thread = $("#thread");

function emptyState() {
  return h("div", { class: "empty" },
    h("p", { class: "empty__big", text: "שאל על נפש, גוף ומוח. התשובות מבוססות על מחקרים אמיתיים, עם קישור לכל מקור." }),
    h("p", { class: "empty__small", text: "בכל שאלה אני מחפש ב־Europe PMC וב־PubMed, מעדיף סקירות ומטא־אנליזות, ומסמן מה מוכח, מה ראשוני ומה השערה. אם לא נמצא מספיק, אגיד את זה." }),
    h("ul", { class: "starters" }, STARTERS.map((q) => h("li", {}, h("button", { type: "button", class: "starter", onclick: () => ask(q) }, q)))),
    h("p", { class: "empty__note", text: "לא אבחנה ולא תחליף לרופא או למטפל. השאלות נשלחות לשירות ה־AI ולמאגרי המחקר. היומן והמשימות באתר לא נשלחים לשום מקום." }));
}
function renderThread() {
  thread.replaceChildren();
  if (!convo.messages.length) { thread.append(emptyState()); return; }
  convo.messages.forEach((m) => thread.append(m.role === "user" ? userMsg(m) : aiMsg(m)));
}
const userMsg = (m) => h("div", { class: "msg msg--me", dir: "auto" }, h("p", { text: m.content }));

function aiMsg(m) {
  const id = m.id;
  const el = h("article", { class: "msg msg--ai", id: "m-" + id, lang: m.lang || "he", dir: m.lang && m.lang !== "he" ? "ltr" : "rtl" });
  if (m.risk && m.risk !== "none") el.append(crisisCard(m.risk));
  el.append(h("div", { class: "answer", html: render(m.content, levelMap) }));
  const srcs = m.sources || [], med = m.medline || [];
  if (!m.searched) el.append(h("p", { class: "note", text: "לשאלה הזו לא בוצע חיפוש מחקרים." }));
  else if (!srcs.length && !med.length) el.append(h("p", { class: "note note--warn", text: "החיפוש לא החזיר מחקרים מתאימים, כך שאין לתשובה גיבוי מחקרי. התייחס אליה בזהירות." }));
  if (srcs.length || med.length) {
    const cited = new Set(m.cited || []);
    const citedCards = srcs.map((s, i) => [s, i + 1]).filter(([, n]) => cited.has(n));
    const otherCards = srcs.map((s, i) => [s, i + 1]).filter(([, n]) => !cited.has(n));
    el.append(h("section", { class: "srcs", dir: "rtl", lang: "he" },
      h("h4", { class: "srcs__title", text: citedCards.length ? `מקורות שצוטטו (${citedCards.length})` : "מקורות" }),
      citedCards.map(([s, n]) => sourceCard(s, n, id)),
      med.map((x, i) => medlineCard(x, i + 1, id)),
      otherCards.length ? h("details", { class: "srcs__more" },
        h("summary", { text: `עוד ${otherCards.length} מקורות שנבדקו ולא צוטטו` }),
        otherCards.map(([s, n]) => sourceCard(s, n, id))) : null));
  }
  el.append(h("footer", { class: "msg__meta", dir: "rtl", lang: "he" },
    m.queries?.length ? h("p", {}, "חיפשתי: ", h("bdi", { dir: "ltr", text: m.queries.join(" · ") })) : null,
    h("p", { text: [m.engine && `מאגר: ${m.engine}`, m.provider && `נכתב ע"י ${m.provider}`, m.model && `(${m.model})`].filter(Boolean).join(" ") })));
  el.append(h("div", { class: "msg__actions", dir: "rtl" },
    h("button", { type: "button", class: "chip", onclick: () => ask("תסביר את זה בצורה פשוטה יותר", { reuse: m, mode: "simple" }) }, "פשוט יותר"),
    h("button", { type: "button", class: "chip", onclick: () => ask("תסביר את זה לעומק, כולל המנגנונים", { reuse: m, mode: "deep" }) }, "לעומק"),
    h("button", { type: "button", class: "chip", onclick: () => copy(m) }, "העתק")));
  return el;
}
thread.addEventListener("click", (e) => {
  const c = e.target.closest(".cite");
  if (!c) return;
  const msg = c.closest(".msg"); const card = msg && msg.querySelector(`#src-${msg.id.slice(2)}-${c.dataset.cite}`);
  if (!card) return;
  const d = card.closest("details"); if (d) d.open = true;
  card.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "center" });
  card.classList.remove("flash"); void card.offsetWidth; card.classList.add("flash");
});
async function copy(m) {
  const refs = (m.sources || []).map((s, i) => `[${i + 1}] ${s.title}. ${s.authors || ""} ${s.journal || ""} ${s.year || ""}. ${s.url}`).join("\n");
  try { await navigator.clipboard.writeText(m.content + (refs ? "\n\nמקורות:\n" + refs : "")); toast("הועתק."); }
  catch { toast("לא הצלחתי להעתיק."); }
}

function pending() {
  const steps = h("ol", { class: "steps" });
  const el = h("article", { class: "msg msg--ai msg--pending", "aria-busy": "true" }, steps);
  thread.append(el);
  let last = null;
  return {
    el,
    step(text) { if (last) last.classList.add("is-done"); last = h("li", {}, h("span", { class: "steps__dot" }), h("span", { text })); steps.append(last); el.scrollIntoView({ block: "end", behavior: "smooth" }); },
    done() { if (last) last.classList.add("is-done"); },
  };
}

function errorBubble(err, retry) {
  const kids = [h("p", { text: err.message || "משהו השתבש." })];
  if (err.code === "no_provider") kids.push(h("a", { class: "chip", href: "#settings" }, "איך מחברים את ה־AI"));
  if (err.code === "access") kids.push(h("a", { class: "chip", href: "#settings" }, "להזנת קוד כניסה"));
  if (["ai_down", "sources_down", "offline", "unknown", "quota"].includes(err.code)) kids.push(h("button", { type: "button", class: "chip", onclick: retry }, "נסה שוב"));
  if (err.code === "no_provider" || err.code === "quota") kids.push(h("a", { class: "chip", href: "#research", onclick: () => setTimeout(() => { $("#rQ").value = err.question || ""; }, 0) }, "חיפוש מחקרים בלי AI"));
  return h("div", { class: "msg msg--err", role: "alert" }, ...kids);
}

const historyFor = (msgs) => msgs.map((m) => ({ role: m.role, content: m.content }));

async function ask(question, { reuse = null, mode = settings.mode } = {}) {
  question = question.trim();
  if (!question || busy) return;
  if (location.hash !== "#chat") location.hash = "#chat";
  busy = true; $("#send").disabled = true;
  if (!convo.messages.length) { thread.replaceChildren(); convo.title = question.slice(0, 80); }
  const history = historyFor(convo.messages);
  const user = { role: "user", content: question };
  convo.messages.push(user);
  thread.append(userMsg(user));
  const p = pending();
  try {
    let plan = { language: settings.lang !== "auto" ? settings.lang : null, needsResearch: false, queries: [], medlineTerm: "" };
    let risk = "none", sources = [], medline = [], searched = false, engine = "", earlyCrisis = null;
    if (reuse) {
      p.step("משתמש באותם מקורות מהתשובה הקודמת");
      sources = reuse.sources || []; medline = reuse.medline || []; searched = reuse.searched; engine = reuse.engine;
      plan.language = plan.language || reuse.lang; plan.queries = reuse.queries || [];
    } else {
      p.step("מבין את השאלה");
      const r = await api.plan(question, history, settings.lang);
      plan = r.plan; risk = r.risk;
      if (risk !== "none") { earlyCrisis = crisisCard(risk); p.el.before(earlyCrisis); }
      if (plan.needsResearch) {
        p.step("מחפש ב־Europe PMC וב־PubMed, קודם סקירות ומטא־אנליזות");
        const results = await Promise.allSettled(plan.queries.map((q) => api.search(q, { reviews: true, n: 6 })));
        let found = results.filter((x) => x.status === "fulfilled").map((x) => x.value);
        if (found.reduce((a, f) => a + f.results.length, 0) < 4 && plan.queries[0]) {
          try { found.push(await api.search(plan.queries[0], { reviews: false, n: 6 })); } catch { /* keep what we have */ }
        }
        if (!found.length && results.length) throw Object.assign(new api.ApiError("sources_down", 502));
        engine = [...new Set(found.map((f) => f.engine))].join(", ");
        const seen = new Set();
        sources = found.flatMap((f) => f.results).sort((a, b) => b.score - a.score)
          .filter((s) => (seen.has(s.id) ? false : seen.add(s.id))).slice(0, 8);
        if (plan.medlineTerm) {
          try { medline = (await api.topic(plan.medlineTerm, plan.language === "es" ? "es" : "en")).items.slice(0, 1); } catch { /* optional */ }
        }
        searched = true;
        p.step(sources.length ? `נמצאו ${sources.length} מקורות רלוונטיים. מדרג לפי סוג המחקר` : "לא נמצאו מחקרים מתאימים");
      } else {
        p.step("לשאלה הזו לא צריך חיפוש מחקרים");
      }
    }
    p.step("כותב תשובה");
    const r = await api.answer({ question, messages: history, sources, medline, mode, lang: plan.language, searched });
    p.done();
    const msg = { role: "assistant", id: uid(), content: r.answer, lang: r.lang, sources, medline, cited: r.cited, searched, engine, queries: plan.queries, provider: r.provider, model: r.model, risk, mode };
    convo.messages.push(msg);
    earlyCrisis?.remove(); // the answer carries its own copy
    p.el.replaceWith(aiMsg(msg));
    persist(convo);
    if (settings.save === null && convo.messages.length === 2) offerSave();
  } catch (err) {
    convo.messages.pop(); // the question stays on screen, but isn't sent as history again
    err.question = question;
    p.el.replaceWith(errorBubble(err, () => { thread.lastChild.remove(); thread.lastChild?.classList.contains("msg--me") && thread.lastChild.remove(); ask(question, { reuse, mode }); }));
  } finally {
    busy = false; $("#send").disabled = false;
  }
}

function offerSave() {
  const box = h("div", { class: "consent" },
    h("p", { text: "לשמור את השיחות במכשיר הזה? הן יישמרו רק בדפדפן הזה ולא יישלחו לשום מקום. אפשר לשנות בהגדרות." }),
    h("div", { class: "consent__btns" },
      h("button", { type: "button", class: "btn btn--primary btn--sm", onclick: () => { settings.save = true; saveSettings(); persist(convo); box.remove(); toast("השיחות יישמרו במכשיר הזה."); } }, "כן, לשמור"),
      h("button", { type: "button", class: "btn btn--line btn--sm", onclick: () => { settings.save = false; saveSettings(); box.remove(); } }, "לא")));
  thread.append(box);
}

function newChat() {
  convo = { id: uid(), title: "", created: Date.now(), messages: [] };
  renderThread(); location.hash = "#chat"; $("#q").focus();
}

/* ---------- composer ---------- */
function buildComposer() {
  $("#modes").append(...MODES.map(([k, label]) => h("button", {
    type: "button", class: "mode", role: "radio", "aria-checked": String(settings.mode === k), "data-mode": k,
    onclick: () => { settings.mode = k; saveSettings(); $$("#modes .mode").forEach((b) => b.setAttribute("aria-checked", String(b.dataset.mode === k))); },
  }, label)));
  const q = $("#q");
  const grow = () => { q.style.height = "auto"; q.style.height = Math.min(q.scrollHeight, 160) + "px"; };
  q.addEventListener("input", grow);
  q.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey && matchMedia("(hover: hover) and (pointer: fine)").matches) { e.preventDefault(); $("#composer").requestSubmit(); }
  });
  $("#composer").addEventListener("submit", (e) => {
    e.preventDefault();
    const v = q.value.trim(); if (!v || busy) return;
    q.value = ""; grow(); ask(v);
  });
  $("#newChat").onclick = newChat;
}

/* ---------- library ---------- */
function renderShelf(id) {
  $("#shelfTabs").replaceChildren(...SHELVES.map((s) => h("button", {
    type: "button", role: "tab", "aria-selected": String(s.id === id), class: "seg__b", onclick: () => renderShelf(s.id),
  }, s.name)));
  const shelf = SHELVES.find((s) => s.id === id);
  $("#topicView").hidden = true; $("#shelf").hidden = false;
  $("#shelf").replaceChildren(h("ul", { class: "topics" }, shelf.topics.map((t) =>
    h("li", {}, h("button", { type: "button", class: "topic", onclick: () => openTopic(t) },
      h("span", { class: "topic__name", text: t.he }), h("bdi", { class: "topic__en", dir: "ltr", text: t.query.split(" ").slice(0, 3).join(" ") }))))));
}
async function openTopic(t) {
  const v = $("#topicView");
  $("#shelf").hidden = true; v.hidden = false;
  const reviews = h("div", { class: "loading", text: "טוען סקירות מחקר..." });
  const summary = t.term ? h("div", { class: "loading", text: "טוען סיכום מ־MedlinePlus..." }) : null;
  v.replaceChildren(
    h("button", { type: "button", class: "back", onclick: () => { v.hidden = true; $("#shelf").hidden = false; } }, icon("i-back"), "חזרה"),
    h("h2", { class: "topic__title", text: t.he }),
    h("div", { class: "qs" }, h("h3", { text: "שאלות לשאול" }), t.qs.map((q) => h("button", { type: "button", class: "starter", onclick: () => ask(q) }, q))),
    summary ? h("section", { class: "tblock" }, h("h3", { text: "מה זה, בקצרה" }), summary) : null,
    h("section", { class: "tblock" }, h("h3", { text: "סקירות מחקר מובילות" }), reviews));
  window.scrollTo(0, 0); $(".views").scrollTo(0, 0);
  if (t.term) api.topic(t.term).then((r) => {
    summary.replaceWith(r.items.length ? medlineCard(r.items[0], 1) : h("p", { class: "hint", text: "אין סיכום ב־MedlinePlus לנושא הזה." }));
  }).catch((e) => summary.replaceWith(h("p", { class: "hint", text: e.message })));
  api.search(t.query, { reviews: true, n: 5 }).then((r) => {
    reviews.replaceWith(h("div", {}, r.results.length ? r.results.map((s) => sourceCard(s)) : h("p", { class: "hint", text: "לא נמצאו סקירות." }),
      h("p", { class: "hint", text: `מתוך ${r.total.toLocaleString("he-IL")} פרסומים ב־${r.engine}.` })));
  }).catch((e) => reviews.replaceWith(h("p", { class: "hint", text: e.message })));
}

/* ---------- research ---------- */
function bindResearch() {
  $("#rForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    let q = $("#rQ").value.trim(); if (!q) return;
    const out = $("#rOut");
    out.replaceChildren(h("div", { class: "loading", text: "מחפש..." }));
    let note = null;
    try {
      if (hasHebrew(q)) {
        try {
          const p = await api.plan(q, [], "he");
          if (p.plan.queries[0]) { q = p.plan.queries[0]; note = h("p", { class: "hint" }, "חיפשתי באנגלית: ", h("bdi", { dir: "ltr", text: q })); }
        } catch { note = h("p", { class: "hint", text: "לא הצלחתי לתרגם לאנגלית (ה־AI לא זמין), אז חיפשתי כמו שכתבת." }); }
      }
      const r = await api.search(q, { reviews: $("#rReviews").checked, from: $("#rFrom").value, n: 12 });
      out.replaceChildren(note || "",
        h("p", { class: "hint", text: `${r.total.toLocaleString("he-IL")} פרסומים ב־${r.engine}. מוצגים ${r.results.length} המובילים, מדורגים לפי רלוונטיות, סוג המחקר וציטוטים.` }),
        ...r.results.map((s, i) => {
          const card = sourceCard(s, i + 1);
          card.append(h("button", { type: "button", class: "chip", onclick: () => ask("מה המחקר הזה מצא, ומה המשמעות שלו בשפה פשוטה?", { reuse: { sources: [s], medline: [], searched: true, engine: r.engine, queries: [q] } }) }, "הסבר לי את המחקר הזה"));
          return card;
        }));
      if (!r.results.length) out.append(h("p", { class: "hint", text: "לא נמצאו תוצאות. נסה מילים אחרות, באנגלית, או בטל את הסינון לסקירות." }));
    } catch (err) { out.replaceChildren(h("p", { class: "msg msg--err", text: err.message })); }
  });
}

/* ---------- saved ---------- */
function renderSaved() {
  const out = $("#savedOut");
  if (!settings.save) {
    out.replaceChildren(h("div", { class: "empty" },
      h("p", { class: "empty__big", text: "שמירת שיחות כבויה." }),
      h("p", { class: "empty__small", text: "כשהיא פועלת, השיחות נשמרות רק בדפדפן הזה, במכשיר הזה. הן לא נשלחות לשום מקום ולא מסתנכרנות." }),
      h("button", { type: "button", class: "btn btn--primary", onclick: () => { settings.save = true; saveSettings(); persist(convo); renderSaved(); } }, "להפעיל שמירה במכשיר")));
    return;
  }
  const list = convos();
  const filter = h("input", { type: "search", class: "input", placeholder: "חיפוש בשיחות", "aria-label": "חיפוש בשיחות" });
  const ul = h("ul", { class: "saved" });
  const draw = () => {
    const f = filter.value.trim().toLowerCase();
    const shown = list.filter((c) => !f || c.messages.some((m) => m.content.toLowerCase().includes(f)));
    ul.replaceChildren(...(shown.length ? shown.map((c) => h("li", {},
      h("button", { type: "button", class: "saved__open", onclick: () => { convo = structuredClone(c); renderThread(); location.hash = "#chat"; } },
        h("span", { class: "saved__t", text: c.title || "שיחה" }),
        h("span", { class: "saved__d", text: new Date(c.updated || c.created).toLocaleString("he-IL", { dateStyle: "medium", timeStyle: "short" }) + ` · ${Math.ceil(c.messages.length / 2)} שאלות` })),
      h("button", { type: "button", class: "chip chip--danger", onclick: (e) => {
        const b = e.currentTarget;
        if (!b.dataset.armed) { b.dataset.armed = "1"; b.textContent = "בטוח?"; return; }
        store.set(CKEY, convos().filter((x) => x.id !== c.id)); renderSaved();
      } }, "מחק"))) : [h("li", { class: "hint", text: list.length ? "אין שיחה שמתאימה לחיפוש." : "עוד אין שיחות שמורות." })]));
  };
  filter.addEventListener("input", draw);
  out.replaceChildren(filter, ul,
    list.length ? h("div", { class: "row" },
      h("button", { type: "button", class: "btn btn--line", onclick: exportAll }, "הורד את כל השיחות כקובץ טקסט"),
      h("button", { type: "button", class: "btn btn--danger", onclick: () => { if (confirm("למחוק את כל השיחות השמורות מהמכשיר הזה?")) { store.del(CKEY); renderSaved(); toast("כל השיחות נמחקו."); } } }, "מחק הכול")) : null);
  draw();
}
function exportAll() {
  const txt = convos().map((c) => `${c.title}\n${new Date(c.created).toLocaleString("he-IL")}\n\n` + c.messages.map((m) =>
    (m.role === "user" ? "שאלה: " : "תשובה:\n") + m.content + (m.sources?.length ? "\n\nמקורות:\n" + m.sources.map((s, i) => `[${i + 1}] ${s.title}. ${s.journal || ""} ${s.year || ""}. ${s.url}`).join("\n") : "")).join("\n\n")).join("\n\n==========\n\n");
  const a = h("a", { href: URL.createObjectURL(new Blob(["﻿" + txt], { type: "text/plain;charset=utf-8" })), download: "conversations.txt" });
  document.body.append(a); a.click(); a.remove();
}

/* ---------- settings ---------- */
let serverStatus = null;
async function renderSettings() {
  const out = $("#settingsOut");
  const radio = (name, value, label, cur, on) => h("label", { class: "opt" },
    h("input", { type: "radio", name, value, checked: cur === value, onchange: () => on(value) }), h("span", { text: label }));
  const statusBox = h("div", { class: "status", text: "בודק את השרת..." });
  const codeInput = h("input", { class: "input", type: "password", value: settings.code, autocomplete: "off", placeholder: "קוד כניסה", "aria-label": "קוד כניסה" });
  out.replaceChildren(
    h("section", { class: "set" }, h("h2", { text: "מראה" }),
      h("div", { class: "opts" }, [["auto", "לפי המכשיר"], ["dark", "כהה"], ["light", "בהיר"]].map(([v, l]) => radio("theme", v, l, settings.theme, (x) => { settings.theme = x; saveSettings(); applyTheme(); })))),
    h("section", { class: "set" }, h("h2", { text: "שפת התשובות" }),
      h("div", { class: "opts" }, [["auto", "כמו השאלה"], ["he", "עברית"], ["es", "Español"], ["en", "English"]].map(([v, l]) => radio("lang", v, l, settings.lang, (x) => { settings.lang = x; saveSettings(); })))),
    h("section", { class: "set" }, h("h2", { text: "שמירת שיחות" }),
      h("label", { class: "switch" }, h("input", { type: "checkbox", checked: Boolean(settings.save), onchange: (e) => { settings.save = e.target.checked; saveSettings(); if (settings.save) persist(convo); toast(settings.save ? "השיחות יישמרו במכשיר הזה." : "שמירה כבויה. שיחות ששמרת קודם נשארות עד שתמחק אותן."); } }),
        h("span", { text: "לשמור שיחות בדפדפן הזה בלבד" }))),
    h("section", { class: "set" }, h("h2", { text: "קוד כניסה" }),
      h("p", { class: "hint", text: "אם הגדרת קוד בשרת, הזן אותו כאן פעם אחת. הוא נשמר רק במכשיר הזה." }),
      h("div", { class: "row" }, codeInput, h("button", { type: "button", class: "btn btn--primary btn--sm", onclick: () => { settings.code = codeInput.value.trim(); saveSettings(); api.setAccessCode(settings.code); toast("הקוד נשמר."); } }, "שמור"))),
    h("section", { class: "set" }, h("h2", { text: "מצב השרת" }), statusBox),
    h("section", { class: "set" }, h("h2", { text: "פרטיות ובטיחות" }),
      h("ul", { class: "plain" },
        h("li", { text: "השאלות נשלחות לשירות ה־AI (Groq) כדי לכתוב תשובה, ומילות החיפוש נשלחות ל־Europe PMC, ל־PubMed ול־MedlinePlus. לפי התנאים של Groq, הם לא שומרים את התוכן כברירת מחדל ולא מאמנים עליו מודלים." }),
        h("li", { text: "שום דבר מהיומן, מהמשימות או מההרגלים באתר לא נשלח לשום מקום." }),
        h("li", { text: "שיחות נשמרות רק אם הפעלת שמירה, ורק בדפדפן הזה." }),
        h("li", { text: "זה כלי לימודי. הוא לא מאבחן, לא ממליץ על תרופות ולא מחליף רופא או מטפל." }))));
  try { serverStatus = await api.status(); } catch { serverStatus = null; }
  if (!serverStatus) { statusBox.textContent = "לא הצלחתי להגיע לשרת."; return; }
  const ai = serverStatus.ai;
  statusBox.replaceChildren(
    h("p", {}, h("b", { text: "מאגרי מחקר: " }), "Europe PMC, PubMed, MedlinePlus. מחוברים, בלי מפתח."),
    h("p", {}, h("b", { text: "בינה מלאכותית: " }), ai.length ? ai.map((p) => `${p.name} (${p.model})`).join(", ") : "לא מחוברת."),
    h("p", {}, h("b", { text: "קוד כניסה בשרת: " }), serverStatus.accessCode ? "פעיל" : "לא הוגדר. כל מי שיודע את הכתובת יכול להשתמש במכסה שלך."),
    !ai.length || !serverStatus.accessCode ? setupGuide(!ai.length, !serverStatus.accessCode) : null);
}
function setupGuide(needAi, needCode) {
  const link = (href, text) => h("a", { href, target: "_blank", rel: "noopener" }, h("bdi", { text }));
  return h("div", { class: "guide" },
    h("h3", { text: "איך מחברים (חינם, מהטלפון)" }),
    h("ol", {},
      needAi ? h("li", {}, "יוצרים מפתח חינמי באחד מהשירותים (מספיק אחד):",
        h("ul", {},
          h("li", {}, h("b", { text: "GitHub Models" }), " (מומלץ, כבר יש לך חשבון): ", link("https://github.com/settings/personal-access-tokens/new", "github.com/settings/personal-access-tokens/new"), ". נותנים שם, ב־Permissions בוחרים ", h("bdi", { text: "Models: Read-only" }), ", ולוחצים Generate. שם המשתנה: ", h("code", { text: "GITHUB_MODELS_TOKEN" })),
          h("li", {}, h("b", { text: "Groq" }), " (עם q, לא Grok): ", link("https://console.groq.com/keys", "console.groq.com/keys"), ". שם המשתנה: ", h("code", { text: "GROQ_API_KEY" })),
          h("li", {}, h("b", { text: "OpenRouter" }), " (50 שאלות ביום): ", link("https://openrouter.ai/settings/keys", "openrouter.ai/settings/keys"), ". שם המשתנה: ", h("code", { text: "OPENROUTER_API_KEY" })))) : null,
      h("li", {}, "נכנסים ל־", h("a", { href: "https://vercel.com/dashboard", target: "_blank", rel: "noopener" }, "Vercel"), " ← הפרויקט ", h("bdi", { text: "lagdel-bachazara" }), " ← Settings ← Environment Variables, ומוסיפים את המשתנה עם המפתח."),
      needCode ? h("li", {}, "מוסיפים גם משתנה בשם ", h("code", { text: "ACCESS_CODE" }), " עם קוד שרק אתה יודע, ומזינים את אותו קוד כאן למעלה.") : null,
      h("li", { text: "שומרים, ומבקשים ממני לפרסם מחדש (או לוחצים Redeploy ב־Vercel)." })));
}

/* ---------- boot ---------- */
buildComposer();
bindResearch();
renderThread();
show(location.hash.slice(1) || "chat");
