/* Which exercise names get the bench press guide. Run: npm run check:guide-names */
import { guideFor } from '../src/guide/match'

const plan = [
  'בנץ פרס', 'דדליפט', 'לחיצות רגליים', 'תאומים', 'פין בנץ עבודה על כוח מתפרץ', 'חזה עליון דאמבלים',
  'משיכה בפולי עליון', 'חתירה במכשיר', 'כתף אחורית', 'יד קדמי מוט W', 'כפיפת מרפקים בישיבה עם משקולות יד',
  'פרפר במכשיר', 'בנץ אחיזה צרה רוחב הכתפיים', 'פשיטת מרפקים פולי עליון',
]
const expect: Record<string, 'high' | 'review' | null> = {
  'בנץ פרס': 'high', 'Bench Press': 'high', 'bench-press': 'high', 'לחיצת חזה במוט': 'high', 'לחיצת חזה עם מוט': 'high',
  'Barbell Bench Press': 'high', 'Dumbbell Bench Press': null, 'Incline Bench Press': null, 'Close Grip Bench Press': null,
  'פין בנץ עבודה על כוח מתפרץ': null, 'בנץ אחיזה צרה רוחב הכתפיים': null, 'חזה עליון דאמבלים': null,
  'לחיצת חזה במכונה': null, 'לחיצת חזה': 'review', 'בנץ פרס כבד': 'review', 'דדליפט': null,
}
let bad = 0
for (const [name, want] of Object.entries(expect)) {
  const got = guideFor(name)?.confidence ?? null
  if (got !== want) { bad++; console.log(`✗ ${name}: expected ${want}, got ${got}`) }
}
const covered = plan.filter((n) => guideFor(n)?.confidence === 'high')
console.log(`plan: ${plan.length} distinct exercises; with a 3D guide: ${covered.length} (${covered.join(', ')})`)
console.log(bad ? `${bad} name checks failed` : `all ${Object.keys(expect).length} name checks passed`)
process.exit(bad ? 1 : 0)
