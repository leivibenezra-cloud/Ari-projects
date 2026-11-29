import { tasks, weeks, prompts, moods, habits, guides, ironRule, IMG } from "./data.js";
import { store, dayKey, fromKey } from "./store.js";

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const h = (tag, attrs = {}, ...kids) => {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === "class") el.className = v;
    else if (k === "text") el.textContent = v;
    else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? "" : v);
  }
  for (const kid of kids.flat()) if (kid != null) el.append(kid);
  return el;
};
const icon = (id) => {
  const s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  s.setAttribute("aria-hidden", "true");
  const u = document.createElementNS("http://www.w3.org/2000/svg", "use");
  u.setAttribute("href", "#" + id);
  s.append(u);
  return s;
};
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const XP_PER_TASK = 50; // the original site's rule

/* ---------- toast ---------- */
let toastTimer;
function toast(msg) {
  const t = $("#toast");
  t.textContent = msg;
  t.classList.add("is-on");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("is-on"), 2600);
}
function saved(ok, msg) {
  if (ok) toast(msg);
  else { toast("לא הצלחתי לשמור במכשיר. מה שכתבת עדיין על המסך, אל תסגור את הדף."); $("#storageWarn").hidden = false; }
}

/* ---------- images ---------- */
function pic(name, alt, sizes, cls = "", eager = false) {
  const [w, hgt] = IMG[name];
  const img = h("img", {
    src: `img/${name}-1600.webp`,
    srcset: `img/${name}-800.webp 800w, img/${name}-1600.webp 1600w`,
    sizes, width: w, height: hgt, alt,
    loading: eager ? null : "lazy", decoding: "async",
  });
  return h("figure", { class: "media " + cls, "data-alt": alt }, img);
}
// A photo that fails to load shows a calm tone with its description instead of a broken icon.
document.addEventListener("error", (e) => {
  if (e.target.tagName === "IMG") {
    const fig = e.target.closest("figure, picture");
    if (fig) { fig.classList.add("img-failed"); fig.dataset.alt = e.target.alt; }
  }
}, true);

/* ---------- progress ---------- */
let done = new Set(store.tasks());

function programDay() {
  const s = store.start();
  if (!s) return null;
  return Math.floor((fromKey(dayKey()) - fromKey(s)) / 864e5) + 1;
}
const nextTask = () => tasks.find((t) => !done.has(t.n - 1));

function renderProgress() {
  const n = done.size, pct = Math.round((n / 30) * 100);
  $("#barCount").textContent = `${n}/30`;
  $("#lgDone").textContent = n;
  $("#lgPct").textContent = pct + "%";
  $("#lgXp").textContent = (n * XP_PER_TASK).toLocaleString("he-IL");
  const d = programDay();
  $("#lgDay").textContent = d == null ? "עוד לא התחלת" : d <= 30 ? `יום ${d} מתוך 30` : `יום ${d}. עברו 30, ממשיכים`;
  const nx = nextTask();
  $("#lgLine").textContent = n === 0
    ? "עוד לא סימנת כלום. יום 1 לא הולך לשום מקום."
    : n === 30 ? "סימנת את כל 30 המשימות."
    : `סימנת ${n} משימות. הבאה בתור: יום ${nx.n}, ${nx.title}.`;
  $("#lgNote").textContent = n === 30 ? "30 מתוך 30. עכשיו מגיע החלק האמיתי: להמשיך בלי ספירה."
    : n >= 21 ? "נשארו פחות מעשרה ימים. לא עוצרים דווקא עכשיו."
    : n >= 14 ? "אמצע הדרך. בדיוק פה רוב האנשים מוצאים סיבה מצוינת להפסיק. אל תמצא."
    : n >= 1 ? "התחלת. זה כבר יותר ממה שרוב האנשים עושים עם כוונות טובות."
    : "משימה אחת ביום. אף אחד לא מבקש יותר.";
  $$("#ticks li").forEach((li, i) => li.classList.toggle("is-done", done.has(i)));

  const cta = $("#heroCta");
  if (n === 30) { cta.textContent = "לסיכום של יום 30"; cta.href = "#finish"; }
  else if (n === 0) { cta.textContent = "מתחילים. יום 1: למה בכלל התחלת"; cta.href = "#day-1"; }
  else { cta.textContent = `ממשיכים: יום ${nx.n}, ${nx.title}`; cta.href = `#day-${nx.n}`; }

  for (const w of weeks) {
    let c = 0;
    for (let i = w.from; i <= w.to; i++) if (done.has(i - 1)) c++;
    const total = w.to - w.from + 1;
    $$(`[data-week-count="${w.n}"]`).forEach((el) => (el.textContent = `${c}/${total}`));
    $$(`[data-week-bar="${w.n}"]`).forEach((el) => el.style.setProperty("--p", c / total));
  }
  renderTally();
}

function buildTicks() {
  const ol = $("#ticks");
  tasks.forEach((t) => {
    ol.append(h("li", {}, h("a", { href: `#day-${t.n}`, "aria-label": `יום ${t.n}: ${t.title}` })));
  });
}

function setDone(i, value) {
  if (value) { done.add(i); store.ensureStart(); } else done.delete(i);
  const ok = store.setTasks([...done]);
  const row = $(`#day-${i + 1}`);
  if (row) {
    row.classList.toggle("is-done", value);
    $$(".js-check", row).forEach((b) => {
      b.setAttribute("aria-pressed", String(value));
      if (b.classList.contains("dbtn")) b.lastChild.textContent = value ? "בוצע. לחיצה מבטלת" : "סמן שעשיתי את זה";
    });
    if (value && !reduced.matches) {
      row.classList.remove("just-done"); void row.offsetWidth; row.classList.add("just-done");
    }
  }
  renderProgress();
  saved(ok, value ? `יום ${i + 1} בוצע. +${XP_PER_TASK} XP` : `הסימון של יום ${i + 1} בוטל`);
}

/* ---------- weeks ---------- */
function dayRow(t) {
  const i = t.n - 1, isDone = done.has(i);
  const panelId = `p-${t.n}`;
  const check = h("button", {
    type: "button", class: "check js-check", "aria-pressed": String(isDone),
    "aria-label": `סמן את יום ${t.n} כבוצע`, onclick: () => setDone(i, !done.has(i)),
  }, icon("i-check"));
  const head = h("button", {
    type: "button", class: "day__head", "aria-expanded": "false", "aria-controls": panelId,
    onclick: (e) => toggleDay(e.currentTarget),
  },
    h("span", { class: "day__num num", "aria-hidden": "true", text: String(t.n) }),
    h("span", { class: "day__titles" },
      h("span", { class: "day__kicker", text: `יום ${t.n} · ${t.time}` }),
      h("span", { class: "day__title", text: t.title }),
      h("span", { class: "day__goal", text: t.goal })),
    h("span", { class: "day__chev" }, icon("i-chev")));
  const panel = h("div", { class: "day__panel", id: panelId, role: "region", "aria-label": `יום ${t.n}, פירוט` },
    h("div", { class: "day__inner" },
      h("dl", { class: "day__facts" },
        h("div", {}, h("dt", { text: "המטרה" }), h("dd", { text: t.goal })),
        h("div", {}, h("dt", { text: "זמן משוער" }), h("dd", { text: t.time }))),
      h("h4", { class: "day__sub", text: "איך עושים את זה" }),
      h("ol", { class: "steps" }, t.steps.map((s) => h("li", { text: s }))),
      h("div", { class: "doneif" },
        h("h4", { text: "איך יודעים שהשלמת" }),
        h("p", { text: t.done })),
      h("button", { type: "button", class: "dbtn js-check", "aria-pressed": String(isDone), onclick: () => setDone(i, !done.has(i)) },
        icon("i-check"), h("span", { text: isDone ? "בוצע. לחיצה מבטלת" : "סמן שעשיתי את זה" }))));
  return h("li", { class: "day" + (isDone ? " is-done" : ""), id: `day-${t.n}` },
    h("div", { class: "day__row" }, head, check), panel);
}

function toggleDay(btn, force) {
  const open = force ?? btn.getAttribute("aria-expanded") !== "true";
  btn.setAttribute("aria-expanded", String(open));
  btn.closest(".day").classList.toggle("is-open", open);
}

function insert(ins) {
  if (ins.kind === "pair") {
    return h("li", { class: "insert insert--pair", "aria-hidden": "false" },
      h("div", { class: "insert__pair" },
        pic(ins.img, ins.alt, "(min-width: 900px) 30vw, 50vw", "insert__a"),
        pic(ins.img2, ins.alt2, "(min-width: 900px) 30vw, 50vw", "insert__b")),
      h("p", { class: "insert__cap", text: ins.cap }));
  }
  const sizes = ins.kind === "wide" ? "(min-width: 900px) 70vw, 100vw" : "(min-width: 900px) 35vw, 70vw";
  return h("li", { class: `insert insert--${ins.kind}` },
    pic(ins.img, ins.alt, sizes), h("p", { class: "insert__cap", text: ins.cap }));
}

function buildWeeks() {
  const root = $("#weeks");
  const nav = h("nav", { class: "wnav", "aria-label": "ארבעת השבועות" },
    h("h2", { class: "wnav__title", text: "30 משימות. יום אחד בכל פעם." }),
    h("p", { class: "wnav__lead", text: "בכל משימה: מטרה, הוראות, זמן משוער וסימן שאומר שבאמת עשית אותה. נגיעה בשורה פותחת את הפירוט, והעיגול מסמן שעשית." }),
    h("ol", { class: "wnav__list" }, weeks.map((w) =>
      h("li", {}, h("a", { href: `#week-${w.n}` },
        h("span", { class: "wnav__n num", text: String(w.n) }),
        h("span", { class: "wnav__name", text: w.name }),
        h("span", { class: "wnav__c num", "data-week-count": w.n }),
        h("span", { class: "wnav__bar", "data-week-bar": w.n }))))));
  root.append(nav);

  for (const w of weeks) {
    const opener = h("header", { class: "wk__open" },
      pic(w.img, w.alt, w.n === 2 ? "100vw" : "(min-width: 900px) 50vw, 100vw", "wk__img"),
      h("div", { class: "wk__text" },
        h("p", { class: "wk__n num", "aria-hidden": "true", text: String(w.n) }),
        h("h2", { class: "wk__name" }, h("span", { class: "sr", text: `שבוע ${w.n}: ` }), w.name),
        h("p", { class: "wk__days", text: `ימים ${w.from} עד ${w.to}` }),
        h("p", { class: "wk__lead", text: w.lead }),
        h("p", { class: "wk__aim" }, h("b", { text: "המטרה של השבוע: " }), w.aim),
        h("p", { class: "wk__prog" },
          h("span", { class: "wk__bar", "data-week-bar": w.n }),
          h("span", {}, "הושלמו ", h("span", { class: "num", "data-week-count": w.n })))));
    const list = h("ol", { class: "days" });
    for (let d = w.from; d <= w.to; d++) {
      list.append(dayRow(tasks[d - 1]));
      if (w.inserts[d]) list.append(insert(w.inserts[d]));
    }
    root.append(h("section", { class: `wk wk--${w.n}`, id: `week-${w.n}`, "aria-label": `שבוע ${w.n}: ${w.name}` }, opener, list));
  }

  $("#menuWeeks").append(...weeks.map((w) => h("li", {},
    h("a", { href: `#week-${w.n}` }, h("span", { class: "num", text: String(w.n) }), " ", w.name))));
}

/* ---------- journal ---------- */
const startOfYear = new Date(new Date().getFullYear(), 0, 0);
let promptIndex = Math.floor((new Date() - startOfYear) / 864e5) % prompts.length;
let promptIsToday = true;
let mood = "";
let editingId = null;

function showPrompt() {
  const p = prompts[promptIndex];
  $("#promptQ").textContent = p.q;
  $("#promptHint").textContent = p.hint;
  $("#promptLabel").textContent = promptIsToday ? "השאלה של היום" : "שאלה אחרת";
}

function buildMoods() {
  $("#moods").append(...moods.map((m) => h("button", {
    type: "button", class: "chip", "aria-pressed": "false", "data-mood": m,
    onclick: (e) => setMood(mood === m ? "" : m),
  }, m)));
}
function setMood(m) {
  mood = m;
  $$("#moods .chip").forEach((c) => c.setAttribute("aria-pressed", String(c.dataset.mood === m)));
}

const fmtDate = (e) => {
  if (e.ts) {
    const d = new Date(e.ts);
    return d.toLocaleDateString("he-IL", { weekday: "long", day: "numeric", month: "long" }) + ", " +
      d.toLocaleTimeString("he-IL", { hour: "2-digit", minute: "2-digit" });
  }
  return e.date || "";
};

function renderEntries() {
  const all = store.journal();
  const q = $("#jSearch").value.trim().toLowerCase();
  const list = all.slice().reverse().filter((e) => !q ||
    [e.text, e.title, e.mood].some((s) => (s || "").toLowerCase().includes(q)));
  $("#jCount").textContent = all.length ? `(${all.length})` : "";
  const ol = $("#entries");
  ol.replaceChildren();
  if (!all.length) {
    ol.append(h("li", { class: "entries__empty", text: "היומן ריק. הדף הלבן לא נושך." }));
    return;
  }
  if (!list.length) {
    ol.append(h("li", { class: "entries__empty", text: `אין רשומה שמכילה "${$("#jSearch").value.trim()}".` }));
    return;
  }
  for (const e of list) {
    const body = h("p", { class: "entry__text", text: e.text });
    const li = h("li", { class: "entry", "data-id": e.id },
      h("button", { type: "button", class: "entry__open", "aria-expanded": "false",
        onclick: (ev) => {
          const open = ev.currentTarget.getAttribute("aria-expanded") !== "true";
          ev.currentTarget.setAttribute("aria-expanded", String(open));
          li.classList.toggle("is-open", open);
        } },
        h("span", { class: "entry__meta" },
          h("span", { text: fmtDate(e) }),
          e.mood ? h("span", { class: "entry__mood", text: e.mood }) : null),
        h("span", { class: "entry__title", text: e.title || "רשומה" }),
        h("span", { class: "entry__peek", text: e.text.length > 120 ? e.text.slice(0, 120).trim() + "..." : e.text })),
      h("div", { class: "entry__full" },
        body,
        e.edited ? h("p", { class: "entry__edited", text: "נערך" }) : null,
        h("div", { class: "entry__tools" },
          h("button", { type: "button", class: "btn btn--line btn--sm", onclick: () => editEntry(e) }, "ערוך"),
          h("button", { type: "button", class: "btn btn--danger btn--sm", onclick: (ev) => confirmDelete(ev.currentTarget, e.id) }, "מחק"))));
    ol.append(li);
  }
}

function confirmDelete(btn, id) {
  if (btn.dataset.armed) {
    const ok = store.deleteEntry(id);
    if (editingId === id) cancelEdit();
    renderEntries(); renderTally();
    saved(ok, "הרשומה נמחקה.");
    return;
  }
  btn.dataset.armed = "1";
  btn.textContent = "בטוח? לחץ שוב";
  setTimeout(() => { if (btn.isConnected) { delete btn.dataset.armed; btn.textContent = "מחק"; } }, 4000);
}

function editEntry(e) {
  editingId = e.id;
  $("#jText").value = e.text;
  setMood(e.mood || "");
  $("#promptQ").textContent = e.title || "רשומה";
  $("#promptHint").textContent = "עורך רשומה מ" + fmtDate(e);
  $("#promptLabel").textContent = "עריכה";
  $("#saveEntry").textContent = "שמור שינויים";
  $("#cancelEdit").hidden = false;
  $("#composer").scrollIntoView({ behavior: reduced.matches ? "auto" : "smooth", block: "start" });
  $("#jText").focus({ preventScroll: true });
}
function cancelEdit() {
  editingId = null;
  $("#jText").value = "";
  setMood("");
  $("#saveEntry").textContent = "שמור ביומן";
  $("#cancelEdit").hidden = true;
  showPrompt();
}

function journalText() {
  return store.journal().map((e) =>
    `${fmtDate(e)}${e.mood ? " · " + e.mood : ""}\n${e.title || ""}\n\n${e.text}`).join("\n\n----------------\n\n");
}

function bindJournal() {
  showPrompt();
  buildMoods();
  $("#newPrompt").onclick = () => {
    promptIndex = (promptIndex + 1) % prompts.length; promptIsToday = false; showPrompt();
  };
  $("#composer").addEventListener("submit", (ev) => {
    ev.preventDefault();
    const text = $("#jText").value.trim();
    if (!text) { toast("יש פה דף ריק. תכתוב משהו."); $("#jText").focus(); return; }
    let ok;
    if (editingId) { ok = store.updateEntry(editingId, { text, mood }); saved(ok, "השינויים נשמרו."); cancelEdit(); }
    else { ok = store.addEntry({ title: prompts[promptIndex].q, text, mood }); saved(ok, "נשמר ביומן, רק במכשיר הזה."); $("#jText").value = ""; setMood(""); }
    renderEntries(); renderTally();
  });
  $("#cancelEdit").onclick = cancelEdit;
  $("#jSearch").addEventListener("input", renderEntries);
  $("#exportTxt").onclick = () => {
    const c = journalText();
    if (!c) { toast("אין עדיין רשומות להוריד."); return; }
    const a = h("a", { href: URL.createObjectURL(new Blob(["﻿" + c], { type: "text/plain;charset=utf-8" })), download: `journal-${dayKey()}.txt` });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  $("#exportPdf").onclick = () => {
    if (!store.journal().length) { toast("אין עדיין רשומות להדפיס."); return; }
    const box = h("div", { class: "print-journal", id: "printJournal" },
      h("h1", { text: "היומן שלי" }),
      store.journal().map((e) => h("article", {},
        h("p", { class: "pj__meta", text: fmtDate(e) + (e.mood ? " · " + e.mood : "") }),
        h("h2", { text: e.title || "" }),
        h("p", { class: "pj__text", text: e.text }))));
    document.body.append(box);
    document.body.classList.add("printing");
    const done = () => { document.body.classList.remove("printing"); box.remove(); removeEventListener("afterprint", done); };
    addEventListener("afterprint", done);
    print();
    setTimeout(() => { if (document.body.classList.contains("printing") && !matchMedia("print").matches) done(); }, 1500);
  };
  $("#clearJournal").onclick = () => {
    if (!store.journal().length) { toast("היומן כבר ריק."); return; }
    if (confirm("למחוק לצמיתות את כל רשומות היומן מהמכשיר הזה?")) { store.clearJournal(); cancelEdit(); renderEntries(); renderTally(); toast("כל הרשומות נמחקו."); }
  };
}

/* ---------- habits ---------- */
let viewDay = dayKey();
const addDays = (k, n) => { const d = fromKey(k); d.setDate(d.getDate() + n); return dayKey(d); };
const shortDay = ["א׳", "ב׳", "ג׳", "ד׳", "ה׳", "ו׳", "ש׳"];

function streakEnding(map, k) {
  let n = 0;
  while ((map[k] || []).length) { n++; k = addDays(k, -1); }
  return n;
}
function longestStreak(map) {
  let best = 0;
  for (const k of Object.keys(map)) {
    if (!(map[k] || []).length || (map[addDays(k, -1)] || []).length) continue; // only streak starts
    let n = 0, d = k;
    while ((map[d] || []).length) { n++; d = addDays(d, 1); }
    best = Math.max(best, n);
  }
  return best;
}

function renderHabits() {
  const map = store.habits();
  const today = dayKey();
  const on = new Set(map[viewDay] || []);
  const d = fromKey(viewDay);
  const label = viewDay === today ? "היום" : viewDay === addDays(today, -1) ? "אתמול" : "";
  $("#hDate").textContent = (label ? label + ", " : "") + d.toLocaleDateString("he-IL", { weekday: "long", day: "numeric", month: "long" });
  $("#hNext").disabled = viewDay >= today;
  $("#hPrev").disabled = viewDay <= addDays(today, -60);

  const ul = $("#hList");
  ul.replaceChildren(...habits.map((hb) => h("li", {},
    h("button", { type: "button", class: "habit", "aria-pressed": String(on.has(hb.id)), onclick: () => toggleHabit(hb.id) },
      h("span", { class: "habit__box" }, icon("i-check")),
      h("span", { text: hb.label })))));

  // Streak counts back from today, or from yesterday if today is still empty: an unfinished day isn't a broken streak.
  const s = streakEnding(map, (map[today] || []).length ? today : addDays(today, -1));
  $("#hStreak").textContent = s === 0 ? "אין רצף עדיין. סימון אחד מתחיל אותו."
    : s === 1 ? "יום אחד ברצף. כל רצף התחיל ככה."
    : `רצף של ${s} ימים עם לפחות הרגל אחד.`;

  const cols = [];
  let total = 0; const per = {};
  for (let i = 6; i >= 0; i--) {
    const k = addDays(today, -i), ids = map[k] || [];
    total += ids.length; ids.forEach((id) => (per[id] = (per[id] || 0) + 1));
    cols.push(h("li", { class: k === viewDay ? "is-view" : "", style: `--v:${ids.length / habits.length}` },
      h("button", { type: "button", onclick: () => { viewDay = k; renderHabits(); }, "aria-label": `${fromKey(k).toLocaleDateString("he-IL", { weekday: "long" })}: ${ids.length} מתוך ${habits.length}` },
        h("span", { class: "week7__bar" }),
        h("span", { class: "week7__v num", text: String(ids.length) }),
        h("span", { class: "week7__d", text: shortDay[fromKey(k).getDay()] }))));
  }
  $("#week7").replaceChildren(...cols);
  const top = Object.entries(per).sort((a, b) => b[1] - a[1])[0];
  $("#hSum").textContent = total
    ? `השבוע: ${total} סימונים. הכי יציב: ${habits.find((x) => x.id === top[0]).label} (${top[1]} מתוך 7).`
    : "השבוע עוד ריק. הוא לא נעלב. היום זה יום טוב להתחיל.";
}
function toggleHabit(id) {
  const map = store.habits();
  const cur = new Set(map[viewDay] || []);
  cur.has(id) ? cur.delete(id) : cur.add(id);
  const ok = store.setHabitDay(viewDay, habits.map((x) => x.id).filter((x) => cur.has(x)));
  if (!ok) saved(false);
  renderHabits(); renderTally();
}
function bindHabits() {
  $("#hPrev").onclick = () => { viewDay = addDays(viewDay, -1); renderHabits(); };
  $("#hNext").onclick = () => { if (viewDay < dayKey()) { viewDay = addDays(viewDay, 1); renderHabits(); } };
  renderHabits();
}

/* ---------- help ---------- */
function buildHelp() {
  $("#ironRule").textContent = ironRule;
  $("#guides").append(h("ol", { class: "glist" }, guides.map((g, gi) => {
    const id = "g-" + g.id;
    return h("li", { class: "guide" },
      h("button", { type: "button", class: "guide__head", "aria-expanded": "false", "aria-controls": id,
        onclick: (e) => { const b = e.currentTarget, o = b.getAttribute("aria-expanded") !== "true"; b.setAttribute("aria-expanded", String(o)); b.parentElement.classList.toggle("is-open", o); } },
        h("span", { class: "guide__n num", text: String(gi + 1) }),
        h("span", { class: "guide__t", text: g.title }),
        h("span", { class: "day__chev" }, icon("i-chev"))),
      h("div", { class: "day__panel", id, role: "region" },
        h("div", { class: "day__inner" }, h("ol", { class: "steps" }, g.steps.map((s) => h("li", { text: s }))))));
  })));

  const people = store.people();
  $$("#people .people__row").forEach((row, i) => {
    const [n, p] = $$("input", row);
    n.value = people[i].name; p.value = people[i].phone;
    const syncCall = () => {
      const a = $(".call-mini", row), num = p.value.replace(/[^\d+]/g, "");
      a.hidden = num.length < 3;
      if (num) { a.href = "tel:" + num; a.setAttribute("aria-label", "התקשר ל" + (n.value || "איש קשר")); }
    };
    syncCall();
    row.addEventListener("input", syncCall);
  });
  let t;
  $("#people").addEventListener("input", () => {
    clearTimeout(t);
    t = setTimeout(() => {
      const ok = store.setPeople($$("#people .people__row").map((r) => ({ name: $("[name=name]", r).value.trim(), phone: $("[name=phone]", r).value.trim() })));
      if (!ok) saved(false);
    }, 400);
  });
  $("#people").addEventListener("submit", (e) => e.preventDefault());
}

/* ---------- finish ---------- */
function renderTally() {
  const map = store.habits();
  const counts = {};
  Object.values(map).forEach((ids) => ids.forEach((id) => (counts[id] = (counts[id] || 0) + 1)));
  const built = Object.entries(counts).filter(([, c]) => c >= 3).sort((a, b) => b[1] - a[1]).slice(0, 3)
    .map(([id]) => habits.find((x) => x.id === id)?.label).filter(Boolean);
  const rows = [
    ["משימות שהושלמו", `${done.size} מתוך 30`],
    ["רשומות ביומן", String(store.journal().length)],
    ["הרצף הארוך ביותר", (() => { const l = longestStreak(map); return l ? `${l} ימים` : "עוד אין"; })()],
    ["הרגלים שחזרו לפחות 3 פעמים", built.length ? built.join(", ") : "עוד אין. זה בא עם הזמן."],
  ];
  $("#tally").replaceChildren(...rows.map(([k, v]) => h("div", {}, h("dt", { text: k }), h("dd", { text: v }))));
}
function bindFinish() {
  $("#fChanged").value = store.review();
  const f = store.finish();
  $("#fTake").value = f.takeaway; $("#fCommit").value = f.commitment;
  $("#finishForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const a = store.setReview($("#fChanged").value);
    const b = store.setFinish({ takeaway: $("#fTake").value, commitment: $("#fCommit").value });
    saved(a && b, "הסיכום נשמר במכשיר הזה.");
  });
  renderTally();
}

/* ---------- chrome: menu, back to top, deep links, reveal ---------- */
function bindChrome() {
  const menu = $("#menu"), btn = $("#menuBtn");
  const setMenu = (open) => {
    menu.hidden = !open; btn.setAttribute("aria-expanded", String(open));
    document.documentElement.classList.toggle("menu-open", open);
    if (open) $("a", menu).focus(); else btn.focus({ preventScroll: true });
  };
  btn.onclick = () => setMenu(menu.hidden);
  $("#menuClose").onclick = () => setMenu(false);
  menu.addEventListener("click", (e) => { if (e.target.closest("a")) setMenu(false); if (e.target === menu) setMenu(false); });
  addEventListener("keydown", (e) => { if (e.key === "Escape" && !menu.hidden) setMenu(false); });

  const top = $("#toTop");
  let ticking = false;
  addEventListener("scroll", () => {
    if (ticking) return; ticking = true;
    requestAnimationFrame(() => {
      const y = scrollY;
      top.hidden = y < innerHeight * 1.5;
      $("#bar").classList.toggle("is-solid", y > innerHeight * 0.6);
      ticking = false;
    });
  }, { passive: true });
  top.onclick = () => scrollTo({ top: 0, behavior: reduced.matches ? "auto" : "smooth" });

  // Links to a day open it; the hero button also starts the clock.
  const openFromHash = () => {
    const m = location.hash.match(/^#day-(\d+)$/);
    if (m) { const row = $(location.hash); if (row) toggleDay($(".day__head", row), true); }
  };
  addEventListener("hashchange", openFromHash);
  openFromHash();
  $("#heroCta").addEventListener("click", () => { store.ensureStart(); renderProgress(); });

  // One authored moment: week photos unveil as they arrive.
  if (!reduced.matches && "IntersectionObserver" in window) {
    const io = new IntersectionObserver((ents) => ents.forEach((en) => {
      if (en.isIntersecting) { en.target.classList.add("is-in"); io.unobserve(en.target); }
    }), { rootMargin: "0px 0px -15% 0px" });
    $$(".wk__open, .finish__img").forEach((el) => { el.classList.add("will-reveal"); io.observe(el); });
  }
}

/* ---------- boot ---------- */
buildTicks();
buildWeeks();
bindJournal();
renderEntries();
bindHabits();
buildHelp();
bindFinish();
renderProgress();
bindChrome();
$("#reset").onclick = () => {
  if (confirm("לאפס את כל המשימות וההרגלים? היומן האישי יישאר שמור.")) {
    store.resetProgress(); done = new Set();
    $$(".day.is-done").forEach((r) => r.classList.remove("is-done"));
    $$(".js-check").forEach((b) => b.setAttribute("aria-pressed", "false"));
    $$(".dbtn span").forEach((s) => (s.textContent = "סמן שעשיתי את זה"));
    viewDay = dayKey(); renderHabits(); renderProgress();
    toast("המשימות וההרגלים אופסו. היומן נשאר.");
  }
};
if (!store.ok) $("#storageWarn").hidden = false;
document.documentElement.classList.add("ready");
