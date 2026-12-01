/* Which guide (if any) belongs to an exercise name from the coach's sheet.
   Tiny on purpose: it ships with the workout screen; the guide content and the 3D engine load only on tap.

   Rule: a guide is shown only when the name is a known name of exactly that exercise. A name that only
   looks close (another bar, a machine, an incline, a narrow grip, pins...) never gets this animation:
   it is either another exercise or needs a person to check it. */

export type GuideId = 'barbell-bench-press'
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

/** Words that make it a different exercise (or a variation we have not built). */
const OTHER = /(דאמבל|דמבל|משקולות יד|משקולת|מכונה|מכשיר|סמית|שיפוע|עליון|תחתון|צרה|צר|פין|פינים|רצפה|עצירה|כבל|פולי|dumbbell|\bdb\b|machine|smith|incline|decline|close|narrow|pin|floor|spoto|pause|cable|board)/

/** Names that point at a chest press but don't say which one. */
const MAYBE = /(בנץ|לחיצת חזה|bench|chest press)/

export function guideFor(name: string): Match | null {
  const n = normName(name)
  if (BENCH.has(n)) return { id: 'barbell-bench-press', confidence: 'high' }
  if (OTHER.test(n)) return null
  if (MAYBE.test(n)) return { id: 'barbell-bench-press', confidence: 'review', why: 'השם לא אומר בבירור איזה ציוד ואיזה ספסל' }
  return null
}
