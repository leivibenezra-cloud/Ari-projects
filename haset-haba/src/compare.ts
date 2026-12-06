/* What changed between two programs from the coach: matched day by day, exercise by exercise.
   Days match by weekday (or name); exercises by name, and when a name appears twice in a day
   (bench 90×1 then 80×5) by its position among the same-named ones. */
import type { Day, Exercise, Program } from './model'
import { exKey } from './model'

export type Change =
  | { kind: 'up' | 'down'; name: string; from: number; to: number }
  | { kind: 'volume'; name: string; from: string; to: string }
  | { kind: 'effort'; name: string; from: string; to: string }
  | { kind: 'added' | 'removed'; name: string }

export type DayChanges = { day: string; changes: Change[] }

const plan = (e: Exercise) => `${e.sets}×${e.reps}`
const target = (e: Exercise) => (e.weight != null ? `${e.weight}` : e.effort ?? '')

function keyed(d: Day) {
  const seen: Record<string, number> = {}
  return d.exercises.map((e) => {
    const k = exKey(e.name)
    seen[k] = (seen[k] ?? 0) + 1
    return { k: `${k}#${seen[k]}`, e }
  })
}

export function compareDays(prev: Day, cur: Day): Change[] {
  const a = keyed(prev), b = keyed(cur)
  const out: Change[] = []
  for (const { k, e } of b) {
    const old = a.find((x) => x.k === k)?.e
    if (!old) { out.push({ kind: 'added', name: e.name }); continue }
    if (old.weight != null && e.weight != null && old.weight !== e.weight) {
      out.push({ kind: e.weight > old.weight ? 'up' : 'down', name: e.name, from: old.weight, to: e.weight })
    } else if (target(old) !== target(e)) {
      out.push({ kind: 'effort', name: e.name, from: target(old) || '—', to: target(e) || '—' })
    }
    if (plan(old) !== plan(e)) out.push({ kind: 'volume', name: e.name, from: plan(old), to: plan(e) })
  }
  for (const { k, e } of a) if (!b.some((x) => x.k === k)) out.push({ kind: 'removed', name: e.name })
  return out
}

export function comparePrograms(prev: Program, cur: Program): DayChanges[] {
  return cur.days.map((d) => {
    const match = prev.days.find((p) => (d.weekday != null && p.weekday === d.weekday) || p.name === d.name)
    return { day: d.name, changes: match ? compareDays(match, d) : d.exercises.map((e) => ({ kind: 'added' as const, name: e.name })) }
  })
}
