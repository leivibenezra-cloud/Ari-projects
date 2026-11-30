import { useSyncExternalStore } from 'react'
import type { FoodImage, Program, Session, SetLog } from './model'
import { exKey, todayKey } from './model'
import { seedProgram } from './seed'
import type { MotivationState } from './motivation/engine'

type State = {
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
}

const KEY = 'haset-haba:v1'
const load = (): State => {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || 'null')
    if (s) return s
  } catch { /* first run */ }
  const program = seedProgram()
  const demo = import.meta.env.VITE_DEMO === '1'
  return { programs: [program], sessions: demo ? demoSessions(program) : [], food: [], rest: 90, sound: true, seeded: true, demo }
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
  try { localStorage.setItem(KEY, JSON.stringify(state)) } catch { /* storage full */ }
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
    const sess: Session = existing
      ? { ...existing, sets: { ...existing.sets, [exId]: [...(existing.sets[exId] ?? []), log] } }
      : { date, programId, dayId, sets: { [exId]: [log] } }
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
    const prog = s.programs.find((p) => p.id === sess.programId)
    const day = prog?.days.find((d) => d.id === sess.dayId)
    if (!day) continue
    const sets = day.exercises
      .filter((e) => exKey(e.name, e.reps) === key)
      .flatMap((e) => sess.sets[e.id] ?? [])
    if (sets.length) out.push({ date: sess.date, sets })
  }
  return out.sort((a, b) => (a.date < b.date ? 1 : -1))
}
