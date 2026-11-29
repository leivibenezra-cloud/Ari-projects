// Device-only storage. Nothing here ever leaves the browser.
// Keys from the original site are kept so existing progress carries over.
import { legacyHabitIds } from "./data.js";

const K = {
  tasks: "mission30_tasks_v3",      // number[] of task indexes (original key)
  journal: "mission30_journal_v1",  // entries (original key, entries gain id/ts/mood)
  review: "mission30_review",       // "what changed" text (original key)
  oldHabits: "mission30_habits",    // original one-day checkbox indexes
  habits: "mission30_habits_v2",    // { "YYYY-MM-DD": habitId[] }
  start: "mission30_start",         // "YYYY-MM-DD"
  finish: "mission30_finish_v1",    // { takeaway, commitment }
  people: "mission30_people_v1",    // [{ name, phone }]
};

const memory = new Map();
let persistent = true;
let failed = false;

function read(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (raw == null) return memory.has(key) ? memory.get(key) : fallback;
    return JSON.parse(raw);
  } catch {
    persistent = false;
    return memory.has(key) ? memory.get(key) : fallback;
  }
}
function readText(key) {
  try { return localStorage.getItem(key) ?? memory.get(key) ?? ""; }
  catch { persistent = false; return memory.get(key) ?? ""; }
}
function write(key, value, asText = false) {
  memory.set(key, value);
  try {
    localStorage.setItem(key, asText ? value : JSON.stringify(value));
    return true;
  } catch {
    persistent = false; failed = true;
    return false;
  }
}
function remove(key) {
  memory.delete(key);
  try { localStorage.removeItem(key); } catch { /* nothing stored, nothing to remove */ }
}

export const dayKey = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const fromKey = (k) => { const [y, m, d] = k.split("-").map(Number); return new Date(y, m - 1, d); };

const asArray = (v) => (Array.isArray(v) ? v : []);
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

export const store = {
  get ok() { return persistent && !failed; },

  tasks() { return asArray(read(K.tasks, [])).filter((n) => Number.isInteger(n) && n >= 0 && n < 30); },
  setTasks(list) { return write(K.tasks, [...new Set(list)].sort((a, b) => a - b)); },

  start() { const s = read(K.start, null); return typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : null; },
  ensureStart() { if (!this.start()) write(K.start, dayKey()); return this.start(); },

  journal() {
    let changed = false;
    const list = asArray(read(K.journal, [])).filter((e) => e && typeof e.text === "string").map((e) => {
      if (!e.id) { changed = true; return { ...e, id: uid() }; }
      return e;
    });
    if (changed) write(K.journal, list);
    return list;
  },
  addEntry({ title, text, mood }) {
    const now = new Date();
    const list = this.journal();
    list.push({ id: uid(), ts: now.toISOString(), date: now.toLocaleString("he-IL"), title, text, mood: mood || "" });
    return write(K.journal, list);
  },
  updateEntry(id, patch) {
    const list = this.journal().map((e) => (e.id === id ? { ...e, ...patch, edited: new Date().toISOString() } : e));
    return write(K.journal, list);
  },
  deleteEntry(id) { return write(K.journal, this.journal().filter((e) => e.id !== id)); },
  clearJournal() { remove(K.journal); },

  habits() {
    let h = read(K.habits, null);
    if (!h || typeof h !== "object" || Array.isArray(h)) {
      h = {};
      const old = asArray(read(K.oldHabits, []));
      const ids = old.map((i) => legacyHabitIds[i]).filter(Boolean);
      if (ids.length) { h[dayKey()] = ids; write(K.habits, h); }
    }
    return h;
  },
  setHabitDay(key, ids) {
    const h = this.habits();
    if (ids.length) h[key] = ids; else delete h[key];
    return write(K.habits, h);
  },

  review() { return readText(K.review); },
  setReview(text) { return write(K.review, text, true); },
  finish() { const f = read(K.finish, {}); return { takeaway: f.takeaway || "", commitment: f.commitment || "" }; },
  setFinish(patch) { return write(K.finish, { ...this.finish(), ...patch }); },

  people() { const p = asArray(read(K.people, [])); return [0, 1].map((i) => ({ name: p[i]?.name || "", phone: p[i]?.phone || "" })); },
  setPeople(p) { return write(K.people, p); },

  // What the original "reset" promised: tasks and habits. The journal stays.
  resetProgress() { remove(K.tasks); remove(K.habits); remove(K.oldHabits); remove(K.start); },
};
