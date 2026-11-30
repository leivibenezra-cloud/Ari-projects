import { useSyncExternalStore } from 'react'
import type { Day, Exercise, FoodImage, Meal, Program, Session, SetLog } from './model'
import { exKey, todayKey } from './model'
import { seedProgram } from './seed'
import type { MotivationState } from './motivation/engine'

export type Settings = {
  name: string
  units: 'kg' | 'lb'
  vibration: boolean
  reduceMotion: boolean
  /** normal: every moment · quiet: only the daily line and the finish · recovery: calm lines only */
  motivation: 'normal' | 'quiet' | 'recovery'
  notify: { workout: boolean; water: boolean; meals: boolean; weekly: boolean; comeback: boolean; hour: number }
}

export const DEFAULT_SETTINGS: Settings = {
  name: '',
  units: 'kg',
  vibration: true,
  reduceMotion: false,
  motivation: 'normal',
  notify: { workout: false, water: false, meals: false, weekly: false, comeback: false, hour: 18 },
}

export type RestTimer = { endsAt: number; total: number; next: string; msgId?: string }

export type State = {
  /** data format version; see migrate() */
  schema: number
  programs: Program[] // newest first
  sessions: Session[]
  food: FoodImage[]
  rest: number // seconds
  sound: boolean
  seeded: boolean
  /** preview build only: history below is invented */
  demo?: boolean
  /** motivation library: what was shown, favorites, recovery mode */
  motivation?: MotivationState
  settings: Settings
  /** a running rest timer survives the app being closed */
  restTimer?: RestTimer | null
  /** yyyy-mm-dd -> meals that day */
  meals?: Record<string, Meal[]>
  goals?: Goal[]
}

/** Personal goals. Weights in kg. A monthly target can't exceed what the program plans. */
export type Goal =
  | { id: string; kind: 'lift'; key: string; name: string; reps: string; target: number; created: number }
  | { id: string; kind: 'monthly'; target: number; created: number }

export const KEY = 'haset-haba:v1'
export const SCHEMA = 2

/** Problems found while loading or saving, shown to the user by <StorageBanner>. */
export type StorageProblem = null | 'corrupt' | 'save-failed' | 'unavailable'
let problem: StorageProblem = null

const fresh = (): State => {
  const program = seedProgram()
  const demo = import.meta.env.VITE_DEMO === '1'
  return {
    schema: SCHEMA, programs: [program], sessions: demo ? demoSessions(program) : [], food: [],
    rest: 90, sound: true, seeded: true, demo, settings: { ...DEFAULT_SETTINGS },
  }
}

/** Brings stored data of any older version up to SCHEMA without losing anything.
 *  Only adds fields; never removes or rewrites records. */
export function migrate(raw: Partial<State> & Record<string, unknown>): State {
  const s = { ...raw } as State
  s.programs ??= []
  s.sessions ??= []
  s.food ??= []
  s.rest ??= 90
  s.sound ??= true
  s.settings = { ...DEFAULT_SETTINGS, ...(s.settings ?? {}), notify: { ...DEFAULT_SETTINGS.notify, ...(s.settings?.notify ?? {}) } }
  if (s.motivation?.recovery && s.settings.motivation === 'normal') s.settings.motivation = 'recovery'
  s.schema = SCHEMA
  return s
}

const load = (): State => {
  let raw: string | null
  try { raw = localStorage.getItem(KEY) } catch { problem = 'unavailable'; return fresh() }
  if (!raw) return fresh()
  try {
    const parsed = JSON.parse(raw)
    if (!parsed || !Array.isArray(parsed.programs)) throw new Error('not app data')
    if ((parsed.schema ?? 1) < SCHEMA) {
      // keep the untouched old copy once, before the first save in the new format
      try { if (!localStorage.getItem(`${KEY}:before-schema-${SCHEMA}`)) localStorage.setItem(`${KEY}:before-schema-${SCHEMA}`, raw) } catch { /* space */ }
    }
    return migrate(parsed)
  } catch {
    // never overwrite data we could not read: park it under its own key first
    try { localStorage.setItem(`${KEY}:unreadable-${Date.now()}`, raw) } catch { /* space */ }
    problem = 'corrupt'
    return fresh()
  }
}

/** Two invented past weeks so the preview has history to show. Preview build only. */
function demoSessions(p: Program): Session[] {
  const out: Session[] = []
  const now = new Date()
  for (const weeksAgo of [2, 1]) {
    for (const d of p.days) {
      if (d.weekday == null) continue
      const date = new Date(now)
      date.setDate(now.getDate() - now.getDay() + d.weekday - 7 * weeksAgo)
      const sets: Session['sets'] = {}
      d.exercises.forEach((e, i) => {
        const w = e.weight != null ? e.weight - 2.5 * weeksAgo : null
        sets[e.id] = Array.from({ length: e.sets }, (_, k) => ({
          w, r: e.reps.split('-')[0], t: date.getTime() + (i * 6 + k * 2) * 60000,
        }))
      })
      out.push({ date: todayKey(date), programId: p.id, dayId: d.id, sets })
    }
  }
  return out
}

let state = load()
const subs = new Set<() => void>()
const save = () => {
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
    if (problem === 'save-failed') problem = null
  } catch {
    problem = 'save-failed'
  }
}

export const storageProblem = () => problem
export function dismissProblem() { problem = null; subs.forEach((f) => f()) }

/** Replaces everything (restore from backup). The caller has validated `next`. */
export function replaceAll(next: State) {
  state = migrate(next as State & Record<string, unknown>)
  save()
  subs.forEach((f) => f())
}

export function set(fn: (s: State) => State) {
  state = fn(state)
  save()
  subs.forEach((f) => f())
}

export function useStore<T>(pick: (s: State) => T): T {
  return useSyncExternalStore(
    (f) => { subs.add(f); return () => subs.delete(f) },
    () => pick(state),
  )
}

export const getState = () => state

export function current(s: State) {
  return s.programs[0] ?? null
}

export function sessionFor(s: State, programId: string, dayId: string, date = todayKey()) {
  return s.sessions.find((x) => x.date === date && x.programId === programId && x.dayId === dayId)
}

export function logSet(programId: string, dayId: string, exId: string, log: SetLog) {
  const date = todayKey()
  set((s) => {
    const existing = sessionFor(s, programId, dayId, date)
    const ex = s.programs.find((p) => p.id === programId)?.days.find((d) => d.id === dayId)?.exercises.find((e) => e.id === exId)
    const names = { ...(existing?.names ?? {}), ...(ex ? { [exId]: { name: ex.name, reps: ex.reps } } : {}) }
    const sess: Session = existing
      ? { ...existing, names, sets: { ...existing.sets, [exId]: [...(existing.sets[exId] ?? []), log] } }
      : { date, programId, dayId, names, sets: { [exId]: [log] } }
    return { ...s, sessions: [sess, ...s.sessions.filter((x) => x !== existing)] }
  })
}

export function undoSet(programId: string, dayId: string, exId: string) {
  set((s) => {
    const existing = sessionFor(s, programId, dayId)
    if (!existing) return s
    const sets = { ...existing.sets, [exId]: (existing.sets[exId] ?? []).slice(0, -1) }
    return { ...s, sessions: s.sessions.map((x) => (x === existing ? { ...x, sets } : x)) }
  })
}

/** Every logged set of an exercise (matched by name), newest session first, today excluded. */
export function historyOf(s: State, name: string, reps: string) {
  const key = exKey(name, reps)
  const today = todayKey()
  const out: { date: string; sets: SetLog[] }[] = []
  for (const sess of s.sessions) {
    if (sess.date === today) continue
    const sets = Object.entries(sess.sets)
      .filter(([id]) => { const n = exInfo(s, sess, id); return !!n && exKey(n.name, n.reps) === key })
      .flatMap(([, list]) => list)
    if (sets.length) out.push({ date: sess.date, sets })
  }
  return out.sort((a, b) => (a.date < b.date ? 1 : -1))
}

/** Name and rep target of an exercise in a session: from the program, or from the snapshot
 *  taken when the set was logged (so history survives edits, removals and new programs). */
export function exInfo(s: State, sess: Session, exId: string): { name: string; reps: string } | null {
  const e = s.programs.find((p) => p.id === sess.programId)?.days.find((d) => d.id === sess.dayId)?.exercises.find((x) => x.id === exId)
  if (e) return { name: e.name, reps: e.reps }
  return sess.names?.[exId] ?? null
}

/** Edit one logged set (weight / reps), keeping its original time. */
export function editSet(programId: string, dayId: string, exId: string, index: number, patch: Partial<SetLog>, date = todayKey()) {
  set((s) => {
    const sess = sessionFor(s, programId, dayId, date)
    if (!sess) return s
    const list = [...(sess.sets[exId] ?? [])]
    if (!list[index]) return s
    list[index] = { ...list[index], ...patch, edited: Date.now() }
    return { ...s, sessions: s.sessions.map((x) => (x === sess ? { ...x, sets: { ...x.sets, [exId]: list } } : x)) }
  })
}

export function setRestTimer(t: RestTimer | null) {
  set((s) => ({ ...s, restTimer: t }))
}

/** The trainee's own note on an exercise in today's workout (creates the session if needed). */
export function setExerciseNote(programId: string, dayId: string, exId: string, text: string) {
  const date = todayKey()
  set((s) => {
    const existing = sessionFor(s, programId, dayId, date)
    const notes = { ...(existing?.notes ?? {}), [exId]: text }
    if (!text.trim()) delete notes[exId]
    const sess: Session = existing ? { ...existing, notes } : { date, programId, dayId, sets: {}, notes }
    return { ...s, sessions: [sess, ...s.sessions.filter((x) => x !== existing)] }
  })
}

/** Last note written on this exercise (by name + reps) before today. */
export function lastNote(s: State, name: string, reps: string): { date: string; text: string } | null {
  const key = exKey(name, reps)
  const today = todayKey()
  const list = [...s.sessions].filter((x) => x.date !== today && x.notes).sort((a, b) => (a.date < b.date ? 1 : -1))
  for (const sess of list) {
    for (const [id, text] of Object.entries(sess.notes ?? {})) {
      const n = exInfo(s, sess, id)
      if (n && exKey(n.name, n.reps) === key && text.trim()) return { date: sess.date, text }
    }
  }
  return null
}

/** Heaviest weight logged for this exercise before today (0 if never). */
export function bestBefore(s: State, name: string, reps: string) {
  return Math.max(0, ...historyOf(s, name, reps).flatMap((h) => h.sets.map((x) => x.w ?? 0)))
}

/* ---------- editing the plan; history always stays readable ---------- */

function mapDay(s: State, programId: string, dayId: string, fn: (d: Day) => Day): State {
  return {
    ...s,
    programs: s.programs.map((p) => (p.id !== programId ? p : { ...p, days: p.days.map((d) => (d.id === dayId ? fn(d) : d)) })),
  }
}

export function saveExercise(programId: string, dayId: string, ex: Exercise) {
  set((s) => mapDay(s, programId, dayId, (d) => ({
    ...d,
    exercises: d.exercises.some((x) => x.id === ex.id) ? d.exercises.map((x) => (x.id === ex.id ? ex : x)) : [...d.exercises, ex],
  })))
}

/** Removes an exercise from the plan. Its logged sets stay: the name is copied into every
 *  session that used it first, so progress and history still show it. */
export function removeExercise(programId: string, dayId: string, exId: string) {
  set((s) => {
    const ex = s.programs.find((p) => p.id === programId)?.days.find((d) => d.id === dayId)?.exercises.find((e) => e.id === exId)
    const sessions = !ex ? s.sessions : s.sessions.map((x) =>
      x.programId === programId && x.dayId === dayId && x.sets[exId] && !x.names?.[exId]
        ? { ...x, names: { ...(x.names ?? {}), [exId]: { name: ex.name, reps: ex.reps } } }
        : x)
    return mapDay({ ...s, sessions }, programId, dayId, (d) => ({ ...d, exercises: d.exercises.filter((e) => e.id !== exId) }))
  })
}

export function moveExercise(programId: string, dayId: string, exId: string, by: -1 | 1) {
  set((s) => mapDay(s, programId, dayId, (d) => {
    const i = d.exercises.findIndex((e) => e.id === exId)
    const j = i + by
    if (i < 0 || j < 0 || j >= d.exercises.length) return d
    const list = [...d.exercises]
    ;[list[i], list[j]] = [list[j], list[i]]
    return { ...d, exercises: list }
  }))
}

export function setDayNote(programId: string, dayId: string, note: string) {
  set((s) => mapDay(s, programId, dayId, (d) => ({ ...d, note: note.trim() || undefined })))
}

/** yyyy-mm-dd of each day in the current week, Sunday first. */
export function weekDates(ref = new Date()) {
  const start = new Date(ref)
  start.setDate(ref.getDate() - ref.getDay())
  return Array.from({ length: 7 }, (_, i) => { const d = new Date(start); d.setDate(start.getDate() + i); return todayKey(d) })
}

/** Dates this week on which a training day of this program got at least one set. */
export function doneThisWeek(s: State, program: Program): Record<string, string> {
  const dates = new Set(weekDates())
  const out: Record<string, string> = {} // dayId -> date
  for (const x of s.sessions) {
    if (x.programId === program.id && dates.has(x.date) && Object.values(x.sets).some((l) => l.length)) out[x.dayId] = x.date
  }
  return out
}

export function addGoal(g: Goal) { set((s) => ({ ...s, goals: [...(s.goals ?? []).filter((x) => !(x.kind === 'monthly' && g.kind === 'monthly')), g] })) }
export function removeGoal(id: string) { set((s) => ({ ...s, goals: (s.goals ?? []).filter((g) => g.id !== id) })) }

/* ---------- meals: what the coach's menu says, as the trainee typed it ---------- */

const mealsOf = (s: State, date: string) => s.meals?.[date] ?? []
const withMeals = (s: State, date: string, list: Meal[]): State => ({ ...s, meals: { ...(s.meals ?? {}), [date]: list } })

export function addMeal(date: string, meal: Meal) {
  set((s) => withMeals(s, date, [...mealsOf(s, date), meal]))
}
export function updateMeal(date: string, id: string, patch: Partial<Meal>) {
  set((s) => withMeals(s, date, mealsOf(s, date).map((m) => (m.id === id ? { ...m, ...patch } : m))))
}
export function removeMeal(date: string, id: string) {
  set((s) => withMeals(s, date, mealsOf(s, date).filter((m) => m.id !== id)))
}
/** Copies the meal texts and notes of another day (not their done marks or photos). */
export function copyMeals(from: string, to: string, newId: () => string) {
  set((s) => withMeals(s, to, [...mealsOf(s, to), ...mealsOf(s, from).map((m) => ({ id: newId(), slot: m.slot, text: m.text, note: m.note }))]))
}
