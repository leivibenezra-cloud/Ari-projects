export type Exercise = {
  id: string
  name: string
  /** kg, when the coach wrote a number */
  weight: number | null
  /** e.g. "בינוני עד כשל", when the coach wrote an effort level instead of a weight */
  effort: string | null
  sets: number
  /** "5", "12-15" */
  reps: string
  note?: string
}

export type Day = {
  id: string
  /** "ראשון" */
  name: string
  /** 0 = Sunday ... 6 = Saturday, null if the sheet used another label */
  weekday: number | null
  /** "כוח כללי ורגליים" */
  focus: string
  exercises: Exercise[]
  /** the coach's note for this day (typed in the app) */
  note?: string
}

export type Program = {
  id: string
  title: string
  /** the trainee's name, when the sheet has one */
  owner?: string
  importedAt: number
  days: Day[]
}

export type SetLog = { w: number | null; r: string; t: number; /** when it was corrected after the fact */ edited?: number }

export type Session = {
  /** yyyy-mm-dd */
  date: string
  programId: string
  dayId: string
  /** exercise id -> sets done */
  sets: Record<string, SetLog[]>
  /** exercise id -> name and rep target at the time of logging (schema 2+) */
  names?: Record<string, { name: string; reps: string }>
  /** exercise id -> the trainee's own note from this workout */
  notes?: Record<string, string>
}

export type FoodImage = { id: string; addedAt: number }

export type MealSlot = 'breakfast' | 'lunch' | 'dinner' | 'snack'
export const MEAL_SLOTS: { id: MealSlot; label: string }[] = [
  { id: 'breakfast', label: 'בוקר' }, { id: 'lunch', label: 'צהריים' }, { id: 'dinner', label: 'ערב' }, { id: 'snack', label: 'ביניים' },
]
/** A meal on a given day: what the coach's menu says (typed by the user), not computed nutrition. */
export type Meal = { id: string; slot: MealSlot; text: string; note?: string; done?: boolean; photo?: string }

export const WEEKDAYS = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת']

export const uid = () => Math.random().toString(36).slice(2, 10)

export const todayKey = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

/** Muscle-group colour, the same idea as the coach's coloured cells. */
export function groupOf(name: string): { key: string; label: string } {
  const n = name.replace(/\s+/g, ' ')
  if (/דדליפט|דד ליפט/.test(n)) return { key: 'dead', label: 'גב תחתון' }
  if (/רגל|סקוואט|תאומים|ירך|לאנג/.test(n)) return { key: 'legs', label: 'רגליים' }
  if (/כתף|לחיצת כתפיים|הרחקה/.test(n)) return { key: 'shoulder', label: 'כתפיים' }
  if (/מרפק|יד קדמי|יד אחורי|טרייספס|בייספס|פשיטת|כפיפת/.test(n)) return { key: 'arms', label: 'ידיים' }
  if (/משיכ|חתיר|גב|מתח/.test(n)) return { key: 'back', label: 'גב' }
  if (/בנץ|חזה|פרפר|לחיצ|מקבילים|שכיבות/.test(n)) return { key: 'chest', label: 'חזה' }
  return { key: 'other', label: 'כללי' }
}

/** Same exercise = same name and same rep target (a 5-rep strength day and a 10-rep volume day are tracked apart). */
export const exKey = (name: string, reps = '') => `${name.replace(/[\s\-–־]+/g, ' ').trim()}|${reps}`
