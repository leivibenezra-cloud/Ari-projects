/* Exercise guides: the professional content, where it came from, and the 3D asset with its licence.
   One entry per exercise variation (a dumbbell press is its own entry, never this one).
   Every instruction line names the source it rests on (`src`), so it can be checked later. */
import type { GuideId } from './match'
import type { View } from './viewer'
import benchModel from './assets/bench-press.glb?url'
import benchStill1 from './assets/bench-press-1.webp'
import benchStill2 from './assets/bench-press-2.webp'
import benchStill3 from './assets/bench-press-3.webp'

export type Line = { he: string; src: SourceId[] }
export type SourceId = 'nsca-module' | 'nsca-proficiency' | 'ace-chest-press' | 'green-comfort-2007' | 'frontiers-2024' | 'biolsport-2021' | 'bounce' | 'muscles' | 'app'

export type Source = { id: SourceId; title: string; publisher: string; url?: string; supports: string; note?: string }

export type Phase = { id: string; label: string; from: number; to: number; cue: string }

export type Guide = {
  id: GuideId
  name: string
  sub: string
  nameEn: string
  aliases: string[]
  equipment: string[]
  muscles: { main: string[]; helping: string[] }
  movement: string
  setup: Line[]
  execution: Line[]
  breathing: Line[]
  mistakes: Line[]
  safety: Line[]
  phases: Phase[]
  model: {
    url: string
    duration: number
    views: Record<View, { pos: [number, number, number]; target: [number, number, number] }>
    stills: { src: string; phase: string }[]
    credit: string
    licence: string
    /** measured on the built animation (guide-src/build_bench_press.py), checked against the sources */
    checked: string[]
  }
  confidence: 'high'
  sources: Source[]
}

const SOURCES: Record<SourceId, Source> = {
  'nsca-module': {
    id: 'nsca-module', publisher: 'NSCA', title: 'TSAC Module 3.0 – Exercise Technique',
    url: 'https://www.nsca.com/contentassets/24f7e187e9aa4a588439c9612231c7fd/tsac-module-3.0--3.3.pdf',
    supports: 'חמש נקודות מגע; אחיזה מעט רחבה מרוחב הכתפיים; נגיעה קלה בחזה בערך בגובה הפטמות',
  },
  'nsca-proficiency': {
    id: 'nsca-proficiency', publisher: 'NSCA (דף מיומנויות, Western Illinois University)', title: 'NSCA Lifting Proficiencies',
    url: 'https://www.wiu.edu/coehs/healthwellness/documents/exercise_science/lift.pdf',
    supports: 'אחיזה סגורה, כפות ידיים כלפי הרגליים (פרונציה), ברוחב מעט יותר מהכתפיים',
  },
  'ace-chest-press': {
    id: 'ace-chest-press', publisher: 'American Council on Exercise', title: 'Exercise Library: Chest Press',
    url: 'https://acefitness.org/resources/everyone/exercise-library/5/chest-press',
    supports: 'אחיזה מעט רחבה מהכתפיים; רגליים לוחצות ברצפה וירכיים על הספסל; ירידה עד שהמרפקים מעט מתחת לגובה הספסל',
  },
  'green-comfort-2007': {
    id: 'green-comfort-2007', publisher: 'Strength and Conditioning Journal, 2007', title: 'Green & Comfort – The affect of grip width on bench press performance and risk of injury',
    url: 'https://www.researchgate.net/publication/232096734_The_Affect_of_Grip_Width_on_Bench_Press_Performance_and_Risk_of_Injury',
    supports: 'אחיזה רחבה מפי 1.5 מרוחב הכתפיים (ביאקרומיאלי) מעמידה את הכתף במצב פגיע',
    note: 'נקרא דרך תקצירים ומקורות משניים, לא בטקסט המלא',
  },
  'frontiers-2024': {
    id: 'frontiers-2024', publisher: 'Frontiers in Physiology, 2024', title: 'Effects of bench press technique variations on musculoskeletal shoulder loads and potential injury risk',
    url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11224528/',
    supports: 'השוואה של רוחבי אחיזה וזוויות מרפק של 45°, 70° ו־90°; אחיזה צרה יותר הפחיתה עומס על מפרק הכתף',
  },
  'biolsport-2021': {
    id: 'biolsport-2021', publisher: 'Biology of Sport, 2021', title: 'The effect of breathing technique on sticking region during maximal bench press',
    url: 'https://pubmed.ncbi.nlm.nih.gov/34475625/',
    supports: 'נשימה: גוף יציב עם אוויר בתחתית ובחלק הקשה, נשיפה אחריו',
  },
  bounce: {
    id: 'bounce', publisher: 'PowerliftingTechnique.com', title: 'Bench press mistakes',
    url: 'https://powerliftingtechnique.com/bench-press-mistakes/',
    supports: 'הקפצת המוט מהחזה היא טעות נפוצה', note: 'מקור מקצועי משני',
  },
  muscles: {
    id: 'muscles', publisher: 'Fitness Volt', title: 'Barbell Bench Press: Target Pecs, Delts, and Triceps',
    url: 'https://fitnessvolt.com/24117/barbell-bench-press/',
    supports: 'שריר עיקרי: חזה גדול; שרירים עוזרים: כתף קדמית ויד אחורית', note: 'מקור משני',
  },
  app: {
    id: 'app', publisher: 'הסט הבא', title: 'כלל הבטיחות של האפליקציה',
    supports: 'כאב חד: עוצרים. האפליקציה לא נותנת המלצות רפואיות',
  },
}

export const GUIDES: Record<GuideId, Guide> = {
  'barbell-bench-press': {
    id: 'barbell-bench-press',
    name: 'לחיצת חזה במוט',
    sub: 'על ספסל שטוח',
    nameEn: 'Barbell Bench Press',
    aliases: ['בנץ פרס', 'בנץ', 'לחיצת חזה במוט', 'לחיצת חזה עם מוט', 'Bench Press', 'Barbell Bench Press', 'Flat Bench Press'],
    equipment: ['מוט אולימפי', 'ספסל שטוח', 'משקולות', 'מתלה או שומר'],
    muscles: { main: ['חזה גדול'], helping: ['כתף קדמית', 'יד אחורית (טרייספס)'] },
    movement: 'שוכבים על הגב, מורידים את המוט אל החזה ודוחפים אותו חזרה עד שהידיים ישרות.',
    setup: [
      { he: 'חמש נקודות מגע: ראש, גב עליון, ישבן על הספסל, ושתי כפות רגליים שטוחות על הרצפה.', src: ['nsca-module'] },
      { he: 'אחיזה סגורה, האגודל סביב המוט, ברוחב מעט יותר מהכתפיים.', src: ['nsca-proficiency', 'ace-chest-press'] },
      { he: 'מתחילים כשהמוט מעל הכתפיים והידיים ישרות.', src: ['nsca-module'] },
    ],
    execution: [
      { he: 'מורידים לאט ובשליטה עד נגיעה קלה בחזה, בערך בגובה הפטמות.', src: ['nsca-module'] },
      { he: 'המרפקים יורדים באלכסון, לא פתוחים לצדדים. בתחתית הם מעט מתחת לגובה הספסל.', src: ['ace-chest-press', 'frontiers-2024'] },
      { he: 'כפות הרגליים לוחצות ברצפה, והישבן נשאר על הספסל לאורך כל החזרה.', src: ['ace-chest-press', 'nsca-module'] },
      { he: 'דוחפים למעלה עד שהידיים ישרות, והמוט חוזר אל מעל הכתפיים.', src: ['nsca-module'] },
    ],
    breathing: [
      { he: 'שואפים לפני הירידה או בזמנה.', src: ['biolsport-2021'] },
      { he: 'שומרים על בטן יציבה בתחתית ובתחילת הדחיפה, ונושפים אחרי החלק הקשה.', src: ['biolsport-2021'] },
    ],
    mistakes: [
      { he: 'הקפצת המוט מהחזה.', src: ['bounce'] },
      { he: 'הרמת הישבן מהספסל.', src: ['nsca-module'] },
      { he: 'אחיזה רחבה מדי, יותר מפי 1.5 מרוחב הכתפיים.', src: ['green-comfort-2007'] },
      { he: 'מרפקים פתוחים לגמרי לצדדים.', src: ['green-comfort-2007', 'frontiers-2024'] },
      { he: 'אחיזה בלי אגודל: המוט יכול להחליק.', src: ['nsca-proficiency'] },
    ],
    safety: [
      { he: 'כאב חד בכתף, במרפק או בחזה: עוצרים מיד. לא ממשיכים דרך כאב.', src: ['app'] },
      { he: 'כאב שלא עובר: בודקים עם רופא או פיזיותרפיסט, לפני שחוזרים לתרגיל.', src: ['app'] },
      { he: 'בסט כבד: עם שומר (ספוטר) או במתלה עם מוטות ביטחון.', src: ['app'] },
    ],
    phases: [
      { id: 'start', label: 'התחלה', from: 0, to: 0.6, cue: 'המוט מעל הכתפיים, ידיים ישרות. ראש, גב, ישבן וכפות רגליים במקום.' },
      { id: 'lower', label: 'ירידה', from: 0.6, to: 2.6, cue: 'מורידים לאט, כשתי שניות. המרפקים באלכסון, לא לצדדים.' },
      { id: 'touch', label: 'נגיעה', from: 2.6, to: 2.95, cue: 'נגיעה קלה בחזה, בגובה הפטמות בערך. בלי להקפיץ.' },
      { id: 'press', label: 'דחיפה', from: 2.95, to: 3.95, cue: 'דוחפים למעלה ומעט לכיוון הכתפיים. הישבן נשאר על הספסל.' },
      { id: 'finish', label: 'סיום', from: 3.95, to: 4.6, cue: 'ידיים ישרות, המוט שוב מעל הכתפיים. מכאן חזרה נוספת.' },
    ],
    model: {
      url: benchModel,
      duration: 4.6,
      views: {
        side: { pos: [2.75, 0.95, 0.15], target: [0, 0.66, 0.12] },
        front: { pos: [0, 1.9, 2.0], target: [0, 0.7, 0.05] },
        angle: { pos: [1.95, 1.45, 1.75], target: [0, 0.66, 0.1] },
      },
      stills: [
        { src: benchStill1, phase: 'start' },
        { src: benchStill2, phase: 'touch' },
        { src: benchStill3, phase: 'press' },
      ],
      credit: 'הדמות: MakeHuman / MPFB2 (רישיון CC0). התנועה, הציוד והאנימציה נבנו במיוחד עבור הסט הבא, בלי לכידת תנועה ובלי נכסים בתשלום.',
      licence: 'CC0 1.0 (הדמות); קוד הבנייה ב־guide-src',
      checked: [
        'אחיזה: 65 ס״מ, פחות מפי 1.5 מרוחב מפרקי הכתפיים',
        'בתחתית: הזרוע בזווית של כ־53° מהגוף, המרפק כ־8 ס״מ מתחת לגובה הספסל',
        'נגיעה: בקו הפטמות. מסלול המוט: כ־45 ס״מ למעלה ולמטה, כ־13 ס״מ לכיוון הכתפיים בדחיפה',
        'קצב: 2 שניות ירידה, עצירה קצרה, שנייה דחיפה',
      ],
    },
    confidence: 'high',
    sources: (['nsca-module', 'nsca-proficiency', 'ace-chest-press', 'green-comfort-2007', 'frontiers-2024', 'biolsport-2021', 'bounce', 'muscles', 'app'] as SourceId[]).map((k) => SOURCES[k]),
  },
}
