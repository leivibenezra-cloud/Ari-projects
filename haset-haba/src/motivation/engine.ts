/* Picks the right message for the moment. Content lives in library.ts; this file only decides.
   - Each moment (ctx) has its own pool.
   - Messages seen recently are skipped (the last RECENT ids); when a pool runs dry, the one seen
     longest ago comes back first.
   - The opening message is fixed for the whole day (daily rotation).
   - Recovery mode: only `calm` messages, and nothing at all between sets except calm cues.
   - Favorites are kept by id, so they survive library edits. */
import { LIBRARY, type Ctx, type Mood, type Msg } from './library'
import { getState, set } from '../store'
import { todayKey } from '../model'

const RECENT = 60
const byId = new Map(LIBRARY.map((m) => [m.id, m]))
export const msgById = (id: string) => byId.get(id)

export type MotivationState = {
  seen: string[] // newest first
  favorites: string[]
  daily?: { date: string; id: string }
  recovery: boolean
  missedAck?: string // date the missed-workout note was dismissed
}

export const emptyMotivation = (): MotivationState => ({ seen: [], favorites: [], recovery: false })

/** Recovery mode now lives in settings.motivation; the old flag is kept in sync for older data. */
const mot = (): MotivationState => ({ ...(getState().motivation ?? emptyMotivation()), recovery: getState().settings?.motivation === 'recovery' })

/** Small stable hash so a date always maps to the same daily message. */
function hash(s: string) {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  return h >>> 0
}

export function poolFor(ctx: Ctx, recovery: boolean): Msg[] {
  return LIBRARY.filter((m) => m.ctx.includes(ctx) && (!recovery || m.calm))
}

/** Choose without side effects (for previews/tests). */
export function choose(ctx: Ctx, state: MotivationState, salt = ''): Msg | null {
  const pool = poolFor(ctx, state.recovery)
  if (!pool.length) return null
  const fresh = pool.filter((m) => !state.seen.slice(0, RECENT).includes(m.id))
  if (fresh.length) return fresh[hash(`${ctx}|${salt}|${state.seen.length}`) % fresh.length]
  // everything was seen recently: the one seen longest ago
  return [...pool].sort((a, b) => state.seen.indexOf(b.id) - state.seen.indexOf(a.id))[0]
}

function remember(id: string) {
  set((s) => {
    const m = s.motivation ?? emptyMotivation()
    return { ...s, motivation: { ...m, seen: [id, ...m.seen.filter((x) => x !== id)].slice(0, 200) } }
  })
}

/** Pick for a moment and remember it, so it won't come back soon. */
export function pick(ctx: Ctx, salt = ''): Msg | null {
  const m = choose(ctx, mot(), salt)
  if (m) remember(m.id)
  return m
}

/** The message of the day: same one all day, a different one tomorrow. */
export function daily(): Msg | null {
  const st = mot()
  const today = todayKey()
  if (st.daily?.date === today) {
    const known = byId.get(st.daily.id)
    if (known && (!st.recovery || known.calm)) return known
  }
  const pool = poolFor('open', st.recovery).filter((m) => !st.seen.slice(0, RECENT).includes(m.id))
  const list = pool.length ? pool : poolFor('open', st.recovery)
  const m = list[hash(today) % list.length]
  set((s) => {
    const cur = s.motivation ?? emptyMotivation()
    return { ...s, motivation: { ...cur, daily: { date: today, id: m.id }, seen: [m.id, ...cur.seen.filter((x) => x !== m.id)].slice(0, 200) } }
  })
  return m
}

export function toggleFavorite(id: string) {
  set((s) => {
    const m = s.motivation ?? emptyMotivation()
    const has = m.favorites.includes(id)
    return { ...s, motivation: { ...m, favorites: has ? m.favorites.filter((x) => x !== id) : [id, ...m.favorites] } }
  })
}

export function setRecovery(on: boolean) {
  set((s) => ({ ...s, settings: { ...s.settings, motivation: on ? 'recovery' : 'normal' }, motivation: { ...(s.motivation ?? emptyMotivation()), recovery: on } }))
}

export function ackMissed() {
  set((s) => ({ ...s, motivation: { ...(s.motivation ?? emptyMotivation()), missedAck: todayKey() } }))
}

/** A message for how the trainee says they feel. Pain messages are always the safety ones. */
export function pickMood(mood: Mood): Msg | null {
  const st = mot()
  const pool = LIBRARY.filter((m) => m.mood === mood && (!st.recovery || m.calm))
  const fresh = pool.filter((m) => !st.seen.slice(0, RECENT).includes(m.id))
  const list = fresh.length ? fresh : pool
  if (!list.length) return null
  const m = list[hash(`${mood}|${todayKey()}|${st.seen.length}`) % list.length]
  remember(m.id)
  return m
}
