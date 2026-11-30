/* A plain-text summary for the coach, built with simple rules from what was logged.
   No AI involved: every line points to logged data. It never changes the program. */
import { todayKey } from './model'
import { exInfo, type State } from './store'
import { recordEvents, workouts } from './stats'
import { unitsFor } from './units'

export type Report = { title: string; lines: string[]; questions: string[] }

export function coachReport(st: State, days = 14): Report {
  const un = unitsFor(st.settings.units)
  const w = (kg: number) => `${un.show(kg)} ${un.label}`
  const fromD = new Date(); fromD.setDate(fromD.getDate() - (days - 1))
  const from = todayKey(fromD)
  const all = workouts(st)
  const recent = all.filter((x) => x.date >= from)
  const program = st.programs[0]
  const perWeek = program?.days.filter((d) => d.weekday != null).length ?? 0
  const planned = Math.round((perWeek * days) / 7)
  const lines: string[] = []
  const questions: string[] = []

  lines.push(`אימונים ב־${days} הימים האחרונים: ${recent.length}${planned ? ` מתוך ${planned} לפי התוכנית` : ''}.`)

  for (const r of recordEvents(all).filter((r) => r.date >= from)) lines.push(`שיא ב${r.name}: ${w(r.from)} ← ${w(r.to)}.`)

  // same top weight in the last three sessions of an exercise
  const tops = new Map<string, { name: string; list: number[] }>()
  for (const x of all) for (const [k, t] of x.top) { const e = tops.get(k) ?? { name: t.name, list: [] }; e.list.push(t.w); tops.set(k, e) }
  for (const { name, list } of tops.values()) {
    const last = list.slice(-3)
    if (last.length === 3 && last[0] > 0 && last.every((v) => v === last[0])) {
      lines.push(`${name}: אותו משקל (${w(last[0])}) בשלושת האימונים האחרונים.`)
      questions.push(`ב${name} אני על ${w(last[0])} כבר שלושה אימונים. להעלות?`)
    }
  }

  // planned exercises left out or left short on days that were trained
  const skipped = new Map<string, number>(), short = new Map<string, number>()
  for (const s of st.sessions) {
    if (s.date < from || !Object.values(s.sets).some((l) => l.length)) continue
    const day = st.programs.find((p) => p.id === s.programId)?.days.find((d) => d.id === s.dayId)
    for (const e of day?.exercises ?? []) {
      const n = s.sets[e.id]?.length ?? 0
      if (n === 0) skipped.set(e.name, (skipped.get(e.name) ?? 0) + 1)
      else if (n < e.sets) short.set(e.name, (short.get(e.name) ?? 0) + 1)
    }
  }
  for (const [name, n] of skipped) { lines.push(`${name}: דילגתי ${n === 1 ? 'פעם אחת' : `${n} פעמים`}.`); if (n > 1) questions.push(`דילגתי על ${name} כמה פעמים. להחליף אותו או לשנות משהו?`) }
  for (const [name, n] of short) lines.push(`${name}: לא השלמתי את כל הסטים ${n === 1 ? 'פעם אחת' : `${n} פעמים`}.`)

  // the trainee's own notes
  for (const s of st.sessions) {
    if (s.date < from) continue
    for (const [id, text] of Object.entries(s.notes ?? {})) {
      const info = exInfo(st, s, id)
      if (text.trim()) { lines.push(`הערה שלי (${s.date.slice(8, 10)}.${s.date.slice(5, 7)}) על ${info?.name ?? 'תרגיל'}: ${text.trim()}`); questions.push(`לגבי ${info?.name ?? 'תרגיל'}: ${text.trim()}`) }
    }
  }
  if (!recent.length) lines.push('לא נרשמו אימונים בתקופה הזאת.')
  return { title: `סיכום ${days} ימים מהסט הבא`, lines, questions }
}

export const reportText = (r: Report) =>
  [r.title, '', ...r.lines.map((l) => `• ${l}`), ...(r.questions.length ? ['', 'שאלות:', ...r.questions.map((q) => `• ${q}`)] : [])].join('\n')
