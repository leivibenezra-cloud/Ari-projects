/* Everything the progress screens show, computed only from what was logged.
   No estimates, no projections, no invented numbers. */
import type { Session } from './model'
import { exKey, groupOf, todayKey } from './model'
import { exInfo, weekDates, type State } from './store'

export type Workout = { date: string; programId: string; dayId: string; sets: number; volume: number; top: Map<string, { name: string; reps: string; w: number }> }

const volumeOf = (s: Session) => Object.values(s.sets).flat().reduce((a, l) => a + (l.w ?? 0) * (parseInt(l.r, 10) || 0), 0)

/** One entry per session that has at least one logged set, oldest first. */
export function workouts(st: State): Workout[] {
  return st.sessions
    .filter((s) => Object.values(s.sets).some((l) => l.length))
    .map((s) => {
      const top = new Map<string, { name: string; reps: string; w: number }>()
      for (const [id, list] of Object.entries(s.sets)) {
        const info = exInfo(st, s, id)
        if (!info) continue
        const w = Math.max(0, ...list.map((l) => l.w ?? 0))
        const k = exKey(info.name, info.reps)
        if (w > (top.get(k)?.w ?? 0)) top.set(k, { ...info, w })
      }
      return { date: s.date, programId: s.programId, dayId: s.dayId, sets: Object.values(s.sets).reduce((a, l) => a + l.length, 0), volume: volumeOf(s), top }
    })
    .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0))
}

const weekStart = (date: string) => weekDates(new Date(`${date}T12:00:00`))[0]
const addDays = (date: string, n: number) => { const d = new Date(`${date}T12:00:00`); d.setDate(d.getDate() + n); return todayKey(d) }

export type Totals = {
  workouts: number; sets: number; volume: number
  thisMonth: number; lastMonth: number
  weekStreak: number
  thisWeek: { workouts: number; sets: number; volume: number }
  lastWeek: { workouts: number; sets: number; volume: number }
}

export function totals(ws: Workout[], today = todayKey()): Totals {
  const month = today.slice(0, 7)
  const lm = new Date(`${today}T12:00:00`); lm.setMonth(lm.getMonth() - 1)
  const lastMonthKey = todayKey(lm).slice(0, 7)
  const tw = weekStart(today), lw = addDays(tw, -7)
  const sum = (list: Workout[]) => ({ workouts: list.length, sets: list.reduce((a, w) => a + w.sets, 0), volume: Math.round(list.reduce((a, w) => a + w.volume, 0)) })
  // weeks in a row (ending this week or last week) with at least one workout
  const weeks = new Set(ws.map((w) => weekStart(w.date)))
  let streak = 0
  let cursor = weeks.has(tw) ? tw : lw
  while (weeks.has(cursor)) { streak++; cursor = addDays(cursor, -7) }
  return {
    ...sum(ws),
    thisMonth: ws.filter((w) => w.date.startsWith(month)).length,
    lastMonth: ws.filter((w) => w.date.startsWith(lastMonthKey)).length,
    weekStreak: streak,
    thisWeek: sum(ws.filter((w) => w.date >= tw)),
    lastWeek: sum(ws.filter((w) => w.date >= lw && w.date < tw)),
  }
}

export type RecordEvent = { date: string; name: string; reps: string; from: number; to: number }

/** Every time an exercise's top weight beat everything before it (the first session sets the baseline). */
export function recordEvents(ws: Workout[]): RecordEvent[] {
  const best = new Map<string, number>()
  const out: RecordEvent[] = []
  for (const w of ws) {
    for (const [k, t] of w.top) {
      const prev = best.get(k)
      if (prev != null && t.w > prev) out.push({ date: w.date, name: t.name, reps: t.reps, from: prev, to: t.w })
      if (prev == null || t.w > prev) best.set(k, t.w)
    }
  }
  return out
}

export type BestLift = { key: string; name: string; reps: string; w: number; date: string }

export function bestLifts(ws: Workout[]): BestLift[] {
  const m = new Map<string, BestLift>()
  for (const w of ws) for (const [k, t] of w.top) {
    const cur = m.get(k)
    if (!cur || t.w > cur.w) m.set(k, { key: k, name: t.name, reps: t.reps, w: t.w, date: w.date })
  }
  return [...m.values()].filter((b) => b.w > 0).sort((a, b) => b.w - a.w)
}

/** Sets per muscle group in the last 28 days. Groups come from the exercise name, so it says so on screen. */
export function groupSets(st: State, today = todayKey()): { label: string; sets: number }[] {
  const from = addDays(today, -27)
  const m = new Map<string, number>()
  for (const s of st.sessions) {
    if (s.date < from) continue
    for (const [id, list] of Object.entries(s.sets)) {
      const info = exInfo(st, s, id)
      if (!info || !list.length) continue
      const g = groupOf(info.name).label
      m.set(g, (m.get(g) ?? 0) + list.length)
    }
  }
  return [...m].map(([label, sets]) => ({ label, sets })).sort((a, b) => b.sets - a.sets)
}

/* ---------- achievements: computed from the record, each with the date it was earned ---------- */

export type Achievement = { id: string; title: string; detail: string; date: string | null }

export function achievements(st: State, ws: Workout[]): Achievement[] {
  const nth = (n: number) => ws[n - 1]?.date ?? null
  const recs = recordEvents(ws)
  const list: Achievement[] = [
    { id: 'first', title: 'אימון ראשון', detail: 'הסט הראשון נרשם.', date: nth(1) },
    { id: 'w5', title: '5 אימונים', detail: 'חמישה אימונים מסומנים.', date: nth(5) },
    { id: 'w10', title: '10 אימונים', detail: 'עשרה אימונים מסומנים.', date: nth(10) },
    { id: 'w30', title: '30 אימונים', detail: 'שלושים אימונים מסומנים.', date: nth(30) },
    { id: 'w50', title: '50 אימונים', detail: 'חמישים אימונים מסומנים.', date: nth(50) },
    { id: 'pr1', title: 'שיא ראשון', detail: 'הרמת יותר מכל מה שרשמת לפני כן בתרגיל.', date: recs[0]?.date ?? null },
    { id: 'pr10', title: '10 שיאים', detail: 'עשר פעמים שברת את השיא של עצמך.', date: recs[9]?.date ?? null },
  ]
  // full week: every training day of the program was logged within one Sunday-to-Saturday week
  let fullWeek: string | null = null
  const byWeek = new Map<string, Workout[]>()
  for (const w of ws) { const k = weekStart(w.date); byWeek.set(k, [...(byWeek.get(k) ?? []), w]) }
  for (const [, list] of [...byWeek].sort()) {
    const prog = st.programs.find((p) => p.id === list[0].programId)
    const planned = prog?.days.filter((d) => d.weekday != null).length ?? 0
    if (planned && new Set(list.filter((w) => w.programId === prog!.id).map((w) => w.dayId)).size >= planned) { fullWeek = list.at(-1)!.date; break }
  }
  list.push({ id: 'fullweek', title: 'שבוע מלא', detail: 'כל ימי האימון של השבוע בוצעו.', date: fullWeek })
  // consistent month: four weeks in a row with at least two workouts each
  let month: string | null = null
  const weeks = [...byWeek].sort().map(([k, l]) => ({ k, n: l.length, last: l.at(-1)!.date }))
  for (let i = 3; i < weeks.length && !month; i++) {
    const run = weeks.slice(i - 3, i + 1)
    const consecutive = run.every((w, j) => j === 0 || w.k === addDays(run[j - 1].k, 7))
    if (consecutive && run.every((w) => w.n >= 2)) month = run[3].last
  }
  list.push({ id: 'month', title: 'חודש עקבי', detail: 'ארבעה שבועות ברצף עם לפחות שני אימונים בכל אחד.', date: month })
  // comeback: a workout after a break of 10 days or more
  let back: string | null = null
  const dates = [...new Set(ws.map((w) => w.date))]
  for (let i = 1; i < dates.length; i++) {
    const gap = (Date.parse(dates[i]) - Date.parse(dates[i - 1])) / 86400000
    if (gap >= 10) back = dates[i]
  }
  list.push({ id: 'comeback', title: 'חזרת', detail: 'אימון אחרי הפסקה של עשרה ימים או יותר.', date: back })
  return list
}

/* ---------- the journey: real events in time order ---------- */

export type JourneyItem = { date: string; kind: 'program' | 'achievement' | 'record'; title: string; detail?: string; rec?: { from: number; to: number } }

export function journey(st: State, ws: Workout[]): JourneyItem[] {
  const items: JourneyItem[] = []
  for (const p of st.programs) items.push({ date: todayKey(new Date(p.importedAt)), kind: 'program', title: 'תוכנית חדשה מהמאמן', detail: p.title })
  for (const a of achievements(st, ws)) if (a.date) items.push({ date: a.date, kind: 'achievement', title: a.title, detail: a.detail })
  for (const r of recordEvents(ws)) items.push({ date: r.date, kind: 'record', title: `שיא: ${r.name}`, rec: { from: r.from, to: r.to } })
  return items.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0))
}
