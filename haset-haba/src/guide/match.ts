/* Which guide (if any) belongs to an exercise name from the coach's sheet.
   Tiny on purpose: it ships with the workout screen; the guide content and the 3D engine load only on tap.

   Rule: a guide is shown only when the name is a known name of exactly that exercise. A name that only
   looks close (another bar, a machine, another angle, pins...) never gets an animation:
   it is either another exercise or needs a person to check it. */

export type GuideId = 'barbell-bench-press' | 'close-grip-bench-press' | 'incline-dumbbell-press' | 'lat-pulldown' | 'pec-deck'
export type Match = { id: GuideId; confidence: 'high' } | { id: GuideId; confidence: 'review'; why: string }

export const normName = (s: string) =>
  s.toLowerCase()
    .replace(/[״"'׳`]/g, '')
    .replace(/[\s\-–־_.,/()]+/g, ' ')
    .trim()

/** Every known name for the flat barbell bench press, normalised. */
const BENCH = new Set([
  'בנץ פרס', 'בנץ', 'בנץ פרס במוט', 'בנץ פרס מוט', 'בנץ פרס שטוח', 'בנץ שטוח',
  'לחיצת חזה במוט', 'לחיצת חזה עם מוט', 'לחיצת חזה מוט', 'לחיצת חזה במוט על ספסל שטוח',
  'לחיצת חזה שטוחה במוט', 'לחיצת חזה שטוח במוט', 'לחיצת חזה במוט ספסל שטוח',
  'bench press', 'bench', 'barbell bench press', 'bb bench press', 'bb bench', 'flat bench press',
  'flat barbell bench press', 'barbell bench',
].map(normName))

/** Every known name for the close-grip barbell bench press (flat bench), normalised. */
const CLOSE = new Set([
  'בנץ אחיזה צרה', 'בנץ אחיזה צרה רוחב הכתפיים', 'בנץ אחיזה צרה ברוחב הכתפיים', 'בנץ פרס אחיזה צרה',
  'בנץ פרס באחיזה צרה', 'בנץ באחיזה צרה', 'בנץ צר', 'לחיצת חזה אחיזה צרה', 'לחיצת חזה באחיזה צרה',
  'לחיצת חזה במוט אחיזה צרה', 'לחיצת חזה במוט באחיזה צרה',
  'close grip bench press', 'close grip bench', 'close grip barbell bench press', 'cgbp', 'narrow grip bench press',
].map(normName))

/** Every known name for the incline dumbbell press, normalised. */
const INCLINE_DB = new Set([
  'חזה עליון דאמבלים', 'חזה עליון דמבלים', 'חזה עליון עם דאמבלים', 'חזה עליון בדאמבלים', 'חזה עליון משקולות יד',
  'חזה עליון עם משקולות יד', 'לחיצת חזה בשיפוע עם דאמבלים', 'לחיצת חזה בשיפוע דאמבלים', 'לחיצת חזה עליון דאמבלים',
  'לחיצת חזה עליון עם דאמבלים', 'לחיצת דאמבלים בשיפוע', 'לחיצת חזה בשיפוע חיובי עם דאמבלים',
  'incline dumbbell press', 'incline dumbbell bench press', 'incline db press', 'db incline press', 'dumbbell incline press',
  'incline dumbbell chest press',
].map(normName))

/** Every known name for the wide overhand lat pulldown to the chest, normalised. Not: close/V grip, underhand,
    behind the neck, one arm, straight arms, the triceps pushdown on the same pulley. */
const PULLDOWN = new Set([
  'משיכה בפולי עליון', 'משיכת פולי עליון', 'פולי עליון', 'פולי עליון לחזה', 'משיכה בפולי עליון לחזה',
  'משיכה בפולי עליון אחיזה רחבה', 'פולי עליון אחיזה רחבה', 'משיכת פולי עליון אחיזה רחבה', 'פולי עליון רחב',
  'משיכה בפולי עליון לפנים', 'פולי עליון מלפנים', 'משיכה לחזה בפולי עליון', 'מתח בפולי', 'מתח בפולי עליון',
  'lat pulldown', 'lat pull down', 'lat pulldowns', 'wide grip lat pulldown', 'wide grip pulldown', 'lat pulldown wide grip',
  'front lat pulldown', 'cable lat pulldown', 'pulldown', 'pull down', 'lat pull',
].map(normName))

/** Every known name for the seated machine fly / pec deck (chest), normalised. Not: the reverse fly (rear delt). */
const PEC_DECK = new Set([
  'פרפר במכשיר', 'פרפר מכשיר', 'פרפר במכונה', 'פרפר מכונה', 'מכשיר פרפר', 'מכונת פרפר', 'פרפר בישיבה במכשיר',
  'פרפר לחזה במכשיר', 'פרפר חזה במכשיר', 'פרפר חזה מכשיר', 'פק דק', 'פרפר בפק דק', 'פרפר פק דק', 'פק דק פרפר',
  'pec deck', 'pec deck fly', 'pec dec', 'pec fly', 'pec fly machine', 'machine fly', 'machine chest fly', 'seated machine fly',
  'butterfly', 'butterfly machine', 'machine flye', 'lever seated fly',
].map(normName))

/** Words that make it a different exercise (or a variation we have not built). */
const OTHER = /(דאמבל|דמבל|משקולות יד|משקולת|מכונה|מכשיר|סמית|שיפוע|עליון|תחתון|צרה|צר|פין|פינים|רצפה|עצירה|כבל|פולי|dumbbell|\bdb\b|machine|smith|incline|decline|close|narrow|pin|floor|spoto|pause|cable|board)/

/** Names that point at a chest press but don't say which one. */
const MAYBE = /(בנץ|לחיצת חזה|bench|chest press)/

export function guideFor(name: string): Match | null {
  const n = normName(name)
  if (BENCH.has(n)) return { id: 'barbell-bench-press', confidence: 'high' }
  if (CLOSE.has(n)) return { id: 'close-grip-bench-press', confidence: 'high' }
  if (INCLINE_DB.has(n)) return { id: 'incline-dumbbell-press', confidence: 'high' }
  if (PULLDOWN.has(n)) return { id: 'lat-pulldown', confidence: 'high' }
  if (PEC_DECK.has(n)) return { id: 'pec-deck', confidence: 'high' }
  if (OTHER.test(n)) return null
  if (MAYBE.test(n)) return { id: 'barbell-bench-press', confidence: 'review', why: 'השם לא אומר בבירור איזה ציוד ואיזה ספסל' }
  return null
}
