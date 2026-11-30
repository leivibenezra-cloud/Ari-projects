import * as XLSX from 'xlsx'
import { type Day, type Exercise, type Program, WEEKDAYS, uid } from './model'

type Cols = { name: number; weight: number; sets: number; reps: number; note: number }

const clean = (v: unknown) => String(v ?? '').replace(/\s+/g, ' ').trim()

/** "בינוני - כשל", "בינוני-כשל" -> "בינוני עד כשל" */
export function normEffort(s: string) {
  return s.replace(/\s*[-–־]\s*/g, ' עד ').replace(/בינוני\s+כשל/, 'בינוני עד כשל').replace(/\s+/g, ' ').trim()
}

function readWeight(raw: string): { weight: number | null; effort: string | null } {
  if (!raw) return { weight: null, effort: null }
  const m = raw.replace(',', '.').match(/^(\d+(?:\.\d+)?)\s*(ק"?ג|קג|kg)?$/i)
  if (m) return { weight: Number(m[1]), effort: null }
  return { weight: null, effort: normEffort(raw) }
}

function weekdayOf(label: string): number | null {
  const i = WEEKDAYS.findIndex((d) => new RegExp(`(^|\\s|')${d}($|\\s)`).test(label))
  if (i >= 0) return i
  const letters = ['א', 'ב', 'ג', 'ד', 'ה', 'ו', 'ש']
  const m = label.match(/יום\s+([אבגדהוש])['׳]?$/)
  return m ? letters.indexOf(m[1]) : null
}

function findCols(row: string[]): Cols | null {
  const at = (re: RegExp) => row.findIndex((c) => re.test(c))
  const name = at(/תרגיל/)
  if (name < 0) return null
  return {
    name,
    weight: at(/משקל|ק"ג|עצימות/),
    sets: at(/סט/),
    reps: at(/חזר/),
    note: at(/הער|מנוח|דגש/),
  }
}

/** Turns the coach's sheet into a program. Works on the layout he sends
 *  (title row, red day rows, blue focus rows, a header row, exercise rows)
 *  and tolerates missing rows or other column orders. */
export function parseRows(rows: string[][], fallbackTitle: string): { program: Program; warnings: string[] } {
  const warnings: string[] = []
  const days: Day[] = []
  let title = ''
  let owner = ''
  const setTitle = (cells: string[]) => {
    const t = cells.find((c) => /שבוע|תוכנית/.test(c))
    title = t ?? cells.join(' ')
    owner = t ? cells.filter((c) => c !== t).join(' ') : ''
  }
  let cols: Cols | null = null
  const cur: { day: Day | null } = { day: null }

  const newDay = (label: string): Day => {
    const name = label.replace(/^יום\s*/, '').trim() || label
    const d: Day = { id: uid(), name, weekday: weekdayOf(label), focus: '', exercises: [] }
    days.push(d)
    cur.day = d
    return d
  }

  for (const raw of rows) {
    const row = raw.map(clean)
    const filled = row.filter(Boolean)
    if (!filled.length) continue

    const headerCols = findCols(row)
    if (headerCols) {
      cols = headerCols
      if (!cur.day) newDay('יום 1')
      continue
    }

    if (filled.length === 1 || (filled.length === 2 && !cols)) {
      const text = filled.join(' ')
      if (/^יום(\s|$)/.test(text)) { newDay(text); continue }
      if (!days.length && !title) { setTitle(filled); continue }
      if (cur.day && !cur.day.exercises.length) { cur.day.focus = text; continue }
    }

    if (!title && !days.length && filled.length >= 2) { setTitle(filled); continue }
    if (!cols) continue
    const c: Cols = cols
    const cell = (i: number) => (i >= 0 ? row[i] ?? '' : '')
    const name = row[c.name]
    if (!name || /^יום(\s|$)/.test(name)) { if (name) newDay(name); continue }
    const day = cur.day ?? newDay('יום 1')

    const { weight, effort } = readWeight(cell(c.weight))
    const setsN = parseInt(cell(c.sets), 10)
    const reps = cell(c.reps).replace(/\s*[-–־]\s*/g, '-')
    const ex: Exercise = {
      id: uid(),
      name,
      weight,
      effort,
      sets: Number.isFinite(setsN) && setsN > 0 ? Math.min(setsN, 12) : 1,
      reps: reps || '?',
      note: cell(c.note) || undefined,
    }
    if (!Number.isFinite(setsN)) warnings.push(`ב"${name}" לא מצאתי מספר סטים, שמתי 1.`)
    else if (setsN > 12) warnings.push(`ב"${name}" כתובים ${setsN} סטים. הגבלתי ל־12.`)
    day.exercises.push(ex)
  }

  const kept = days.filter((d) => d.exercises.length)
  if (!kept.length) warnings.unshift('לא מצאתי תרגילים. צריך שורה עם הכותרת "תרגיל".')
  // sanity checks: report, never silently fix
  for (const d of days) if (!d.exercises.length) warnings.push(`ביום ${d.name} לא מצאתי תרגילים, והוא לא נכנס.`)
  for (const d of kept) {
    if (d.weekday == null) warnings.push(`לא זיהיתי איזה יום בשבוע זה "${d.name}". הוא ייכנס, אבל לא ייפתח לבד ביום שלו.`)
    for (const e of d.exercises) {
      if (e.weight != null && (e.weight <= 0 || e.weight > 500)) warnings.push(`ב"${e.name}" (יום ${d.name}) המשקל ${e.weight} נראה לא הגיוני. כדאי לבדוק מול המאמן.`)
      if (!/^\d+(-\d+)?$/.test(e.reps)) warnings.push(`ב"${e.name}" (יום ${d.name}) מספר החזרות "${e.reps}" לא מספר. אפשר לתקן אחרי הייבוא.`)
    }
  }
  const names = kept.map((d) => d.name)
  for (const n of new Set(names)) if (names.filter((x) => x === n).length > 1) warnings.push(`יום ${n} מופיע יותר מפעם אחת בקובץ.`)
  return {
    program: { id: uid(), title: title || fallbackTitle, owner: owner || undefined, importedAt: Date.now(), days: kept },
    warnings,
  }
}

export async function parseFile(file: File) {
  const buf = await file.arrayBuffer()
  const wb = XLSX.read(buf, { type: 'array' })
  const rows: string[][] = []
  for (const name of wb.SheetNames) {
    const sheet = wb.Sheets[name]
    rows.push(...(XLSX.utils.sheet_to_json<string[]>(sheet, { header: 1, raw: false, defval: '' }) as string[][]))
  }
  return parseRows(rows, file.name.replace(/\.[^.]+$/, ''))
}

/** Builds an .xlsx in the coach's layout, so the format can be shown to him. */
export function programToXlsx(p: Program): Blob {
  const aoa: (string | number)[][] = [[p.title]]
  for (const d of p.days) {
    aoa.push([`יום ${d.name}`], [d.focus], ['תרגיל', 'משקל', 'סטים', 'חזרות'])
    for (const e of d.exercises) aoa.push([e.name, e.weight ?? e.effort ?? '', e.sets, e.reps])
  }
  const ws = XLSX.utils.aoa_to_sheet(aoa)
  ws['!cols'] = [{ wch: 34 }, { wch: 14 }, { wch: 8 }, { wch: 8 }]
  const wb = XLSX.utils.book_new()
  wb.Workbook = { Views: [{ RTL: true }] }
  XLSX.utils.book_append_sheet(wb, ws, 'תוכנית')
  const out = XLSX.write(wb, { type: 'array', bookType: 'xlsx' })
  return new Blob([out], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
}
