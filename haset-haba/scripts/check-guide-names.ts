/* Which exercise names get which guide. Run: npm run check:guide-names */
import { guideFor } from '../src/guide/match'

const plan = [
  'בנץ פרס', 'דדליפט', 'לחיצות רגליים', 'תאומים', 'פין בנץ עבודה על כוח מתפרץ', 'חזה עליון דאמבלים',
  'משיכה בפולי עליון', 'חתירה במכשיר', 'כתף אחורית', 'יד קדמי מוט W', 'כפיפת מרפקים בישיבה עם משקולות יד',
  'פרפר במכשיר', 'בנץ אחיזה צרה רוחב הכתפיים', 'פשיטת מרפקים פולי עליון',
]
const B = 'barbell-bench-press', C = 'close-grip-bench-press', I = 'incline-dumbbell-press'
// name -> [guide, confidence] or null (no guide)
const expect: Record<string, [string, 'high' | 'review'] | null> = {
  'בנץ פרס': [B, 'high'], 'Bench Press': [B, 'high'], 'bench-press': [B, 'high'], 'לחיצת חזה במוט': [B, 'high'], 'לחיצת חזה עם מוט': [B, 'high'],
  'Barbell Bench Press': [B, 'high'], 'Dumbbell Bench Press': null, 'Incline Bench Press': null,
  'פין בנץ עבודה על כוח מתפרץ': null, 'פין בנץ': null, 'לחיצת חזה במכונה': null, 'לחיצת חזה': [B, 'review'], 'בנץ פרס כבד': [B, 'review'], 'דדליפט': null,
  // close grip
  'בנץ אחיזה צרה רוחב הכתפיים': [C, 'high'], 'בנץ אחיזה צרה': [C, 'high'], 'Close Grip Bench Press': [C, 'high'], 'close-grip bench press': [C, 'high'],
  'בנץ אחיזה צרה בסמית': null, 'Close Grip Dumbbell Press': null, 'בנץ אחיזה צרה בשיפוע': null,
  // incline dumbbells
  'חזה עליון דאמבלים': [I, 'high'], 'חזה עליון עם דאמבלים': [I, 'high'], 'Incline Dumbbell Press': [I, 'high'], 'incline DB press': [I, 'high'],
  'חזה עליון': null, 'חזה עליון במוט': null, 'חזה עליון במכונה': null, 'חזה עליון בסמית': null, 'Incline Barbell Bench Press': null,
  'לחיצת חזה דאמבלים': null, 'Decline Dumbbell Press': null,
}
let bad = 0
for (const [name, want] of Object.entries(expect)) {
  const m = guideFor(name)
  const got = m ? `${m.id}/${m.confidence}` : 'none'
  const w = want ? want.join('/') : 'none'
  if (got !== w) { bad++; console.log(`✗ ${name}: expected ${w}, got ${got}`) }
}
const covered = plan.filter((n) => guideFor(n)?.confidence === 'high')
console.log(`plan: ${plan.length} distinct exercises; with a 3D guide: ${covered.length} (${covered.join(', ')})`)
console.log(bad ? `${bad} name checks failed` : `all ${Object.keys(expect).length} name checks passed`)
process.exit(bad ? 1 : 0)
