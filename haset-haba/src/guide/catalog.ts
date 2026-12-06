/* Exercise guides: the professional content, where it came from, and the 3D asset with its licence.
   One entry per exercise variation (a dumbbell press is its own entry, never this one).
   Every instruction line names the source it rests on (`src`), so it can be checked later. */
import type { GuideId } from './match'
import type { View } from './viewer'
import benchModel from './assets/bench-press.glb?url'
import benchStill1 from './assets/bench-press-1.webp'
import benchStill2 from './assets/bench-press-2.webp'
import benchStill3 from './assets/bench-press-3.webp'
import closeModel from './assets/close-grip-bench.glb?url'
import closeStill1 from './assets/close-grip-bench-1.webp'
import closeStill2 from './assets/close-grip-bench-2.webp'
import closeStill3 from './assets/close-grip-bench-3.webp'
import inclineModel from './assets/incline-db-press.glb?url'
import inclineStill1 from './assets/incline-db-press-1.webp'
import inclineStill2 from './assets/incline-db-press-2.webp'
import inclineStill3 from './assets/incline-db-press-3.webp'
import pulldownModel from './assets/lat-pulldown.glb?url'
import pulldownStill1 from './assets/lat-pulldown-1.webp'
import pulldownStill2 from './assets/lat-pulldown-2.webp'
import pulldownStill3 from './assets/lat-pulldown-3.webp'
import flyModel from './assets/pec-deck.glb?url'
import flyStill1 from './assets/pec-deck-1.webp'
import flyStill2 from './assets/pec-deck-2.webp'
import flyStill3 from './assets/pec-deck-3.webp'

export type Line = { he: string; src: SourceId[] }
export type SourceId = 'nsca-module' | 'nsca-proficiency' | 'ace-chest-press' | 'green-comfort-2007' | 'frontiers-2024' | 'biolsport-2021' | 'bounce' | 'muscles' | 'app'
  | 'plan' | 'nasm-cgbp' | 'mands-cgbp' | 'barbend-cgbp' | 'strengthlevel-cgbp' | 'barnett-1995' | 'lehman-2005'
  | 'ace-incline' | 'exrx-incline-db' | 'ijerph-2020' | 'hdemg-2022' | 'saeterbakken-2011'
  | 'ace-pulldown' | 'nasm-pulldown' | 'signorile-2002' | 'lusk-2010' | 'buonsenso-2025' | 'snyder-2009' | 'healthline-pulldown'
  | 'catalyst-pulldown' | 'nfpt-pulldown' | 'tomsguide-pulldown'
  | 'wiki-machine-fly' | 'exrx-seated-fly' | 'gravitus-pecdeck' | 'nautilus-mistakes' | 'muscleinsider-pecdeck' | 'motra-pecdeck'
  | 'rocha-2007' | 'ace-chest-study'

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
    /** measured on the built animation (guide-src/<exercise>.py and its report), checked against the sources */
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
  plan: {
    id: 'plan', publisher: 'תוכנית האימון של אבי', title: 'שם התרגיל בתוכנית של המאמן',
    supports: 'בנץ אחיזה צרה ״רוחב הכתפיים״; חזה עליון עם דאמבלים; משיכה בפולי עליון (בלי סוג אחיזה: נבנתה האחיזה הרגילה, רחבה ועליונה); פרפר במכשיר',
  },
  'nasm-cgbp': {
    id: 'nasm-cgbp', publisher: 'NASM', title: 'Exercise Library: Close Grip Bench Press',
    url: 'https://www.nasm.org/resource-center/exercise-library/close-grip-bench-press',
    supports: 'אחיזה צרה מהבנץ הרגיל; מדגיש את היד האחורית ופחות את החזה',
    note: 'NASM כותבים ״צר מרוחב הכתפיים״; המאמן כתב ״רוחב הכתפיים״, והאנימציה הולכת לפי המאמן',
  },
  'mands-cgbp': {
    id: 'mands-cgbp', publisher: 'Muscle & Strength', title: 'Close Grip Bench Press',
    url: 'https://www.muscleandstrength.com/exercises/close-grip-bench-press.html',
    supports: 'ידיים ברוחב הכתפיים', note: 'מקור מקצועי משני',
  },
  'barbend-cgbp': {
    id: 'barbend-cgbp', publisher: 'BarBend', title: 'Close-grip bench press mistakes',
    url: 'https://barbend.com/close-grip-bench-press-mistakes/',
    supports: 'ידיים שנוגעות זו בזו (פחות מכ־15 ס״מ) זו אחיזה צרה מדי; מרפקים צמודים לגמרי לצלעות זו טעות; משקל כבד מדי מעביר את העבודה לחזה',
    note: 'מקור מקצועי משני, מצטט מאמן מוסמך NSCA',
  },
  'strengthlevel-cgbp': {
    id: 'strengthlevel-cgbp', publisher: 'Strength Level', title: 'Close Grip Bench Press',
    url: 'https://strengthlevel.com/exercises/close-grip-bench-press',
    supports: 'מורידים אל החלק התחתון של החזה, בלי לפתוח את המרפקים לצדדים', note: 'מקור מקצועי משני',
  },
  'barnett-1995': {
    id: 'barnett-1995', publisher: 'Journal of Strength and Conditioning Research, 1995', title: 'Barnett, Kippers & Turner – Effects of variations of the bench press exercise on the EMG activity of five shoulder muscles',
    url: 'https://www.bisp-surf.de/Record/PU199603106332',
    supports: 'אחיזה צרה: יותר פעילות בראש הארוך של היד האחורית. שיפוע: הראש העליון של החזה לא פעל יותר מאשר בספסל שטוח',
    note: 'נקרא דרך תקציר וסקירות, לא בטקסט המלא',
  },
  'lehman-2005': {
    id: 'lehman-2005', publisher: 'Journal of Strength and Conditioning Research, 2005', title: 'Lehman – The influence of grip width and forearm pronation/supination on upper-body myoelectric activity during the flat bench press',
    url: 'https://pubmed.ncbi.nlm.nih.gov/16095407/',
    supports: 'אחיזה צרה יותר: יותר יד אחורית ופחות חלק החזה האמצעי־תחתון', note: 'החזקה סטטית, 12 גברים',
  },
  'ace-incline': {
    id: 'ace-incline', publisher: 'American Council on Exercise', title: 'Exercise Library: Incline Chest Press',
    url: 'https://www.acefitness.org/resources/everyone/exercise-library/25/incline-chest-press/',
    supports: 'אחיזה סגורה בכפות כלפי הרגליים; ראש, כתפיים, ישבן וכפות רגליים במגע כל הזמן; שכמות אחורה ולמטה; בלי קשת בגב התחתון; דוחפים את שתי המשקולות יחד עד מרפקים ישרים, בגובה העיניים או מעט מעליהן; יורדים אל החזה העליון ומעט לצדדים',
    note: 'נקרא דרך תקצירי חיפוש. ״בגובה העיניים״ כפי שהמתאמן רואה: ידיים אנכיות מעל הכתפיים',
  },
  'exrx-incline-db': {
    id: 'exrx-incline-db', publisher: 'ExRx.net', title: 'Dumbbell Incline Bench Press',
    url: 'https://exrx.net/WeightExercises/PectoralClavicular/DBInclineBenchPress',
    supports: 'מורידים לצדי החזה העליון עד מתיחה קלה בחזה או בכתף',
  },
  'ijerph-2020': {
    id: 'ijerph-2020', publisher: 'Int. J. Environmental Research and Public Health, 2020', title: 'Effect of five bench inclinations on the EMG activity of the pectoralis major, anterior deltoid, and triceps brachii during the bench press',
    url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7579505/',
    supports: 'ספסל שטוח: יותר חזה אמצעי ותחתון. ככל שהשיפוע עולה הכתף הקדמית עובדת יותר, והכי הרבה ב־60°',
  },
  'hdemg-2022': {
    id: 'hdemg-2022', publisher: 'PubMed, 2022', title: 'Non-uniform excitation of the pectoralis major muscle during flat and inclined bench press exercises',
    url: 'https://pubmed.ncbi.nlm.nih.gov/34644424/',
    supports: 'בשיפוע של 45° הפעילות מתרכזת בראש העליון של החזה; בספסל שטוח באמצעי־תחתון',
  },
  'saeterbakken-2011': {
    id: 'saeterbakken-2011', publisher: 'Journal of Sports Sciences, 2011', title: 'Saeterbakken, van den Tillaar & Fimland – Muscle activity and 1-RM strength of three chest-press exercises with different stability requirements',
    url: 'https://read.qxmd.com/read/21225489/a-comparison-of-muscle-activity-and-1-rm-strength-of-three-chest-press-exercises-with-different-stability-requirements',
    supports: 'דאמבלים לעומת מוט: אותה פעילות בחזה ובכתף הקדמית, פחות יד אחורית, ומרימים כ־17% פחות משקל',
    note: 'בספסל שטוח; נקרא דרך תקציר',
  },
  'ace-pulldown': {
    id: 'ace-pulldown', publisher: 'American Council on Exercise', title: 'Exercise Library: Seated Lat Pulldown',
    url: 'https://www.acefitness.org/education-and-resources/lifestyle/exercise-library/158/seated-lat-pulldown',
    supports: 'נטייה קלה לאחור, עד כ־30° מהאנך',
    note: 'הדף עצמו חסום מכאן; הנתון הגיע דרך מקור משני שמצטט את ACE',
  },
  'nasm-pulldown': {
    id: 'nasm-pulldown', publisher: 'NASM', title: 'The biomechanics of the lat pulldown: muscles, grip and form',
    url: 'https://www.nasm.org/resource-center/blog/training/the-biomechanics-of-the-lat-pulldown-muscles-grip-and-form',
    supports: 'קודם מורידים את השכמות, אחר כך המרפקים יורדים אל הצלעות והמוט אל החזה העליון; השרירים העובדים',
    note: 'נקרא דרך תקצירי חיפוש',
  },
  'signorile-2002': {
    id: 'signorile-2002', publisher: 'Journal of Strength and Conditioning Research, 2002', title: 'Signorile, Zink & Szwed – A comparative electromyographical investigation of muscle utilization patterns using various hand positions during the lat pull-down',
    url: 'https://pubmed.ncbi.nlm.nih.gov/12423182/',
    supports: 'אחיזה רחבה מלפני הפנים הפעילה את הגב הרחב יותר מאחיזה צרה, הפוכה או מאחורי הראש',
    note: '10 גברים; נקרא דרך תקציר',
  },
  'lusk-2010': {
    id: 'lusk-2010', publisher: 'Journal of Strength and Conditioning Research, 2010', title: 'Lusk, Hale & Russell – Grip width and forearm orientation effects on muscle activity during the lat pull-down',
    url: 'https://pubmed.ncbi.nlm.nih.gov/20543740/',
    supports: 'מומלץ למשוך מלפנים באחיזה עליונה (כפות קדימה); רוחב האחיזה כמעט לא משנה',
    note: 'נקרא דרך תקציר',
  },
  'buonsenso-2025': {
    id: 'buonsenso-2025', publisher: 'J. Functional Morphology and Kinesiology (MDPI), 2025', title: 'Electromyographic analysis of back muscle activation during lat pulldown exercise: effects of grip variations and forearm orientation',
    url: 'https://www.mdpi.com/2411-5142/10/3/345',
    supports: 'שבעה סוגי אחיזה: אין הבדל מובהק בהפעלת הגב הרחב',
  },
  'snyder-2009': {
    id: 'snyder-2009', publisher: 'Journal of Strength and Conditioning Research, 2009', title: 'Snyder & Leech – Voluntary increase in latissimus dorsi muscle activity during the lat pull-down following expert instruction',
    url: 'https://pubmed.ncbi.nlm.nih.gov/19826307/',
    supports: 'הנחיה להתמקד בשרירי הגב העלתה את פעילות הגב הרחב באותו תרגיל',
    note: 'נקרא דרך כותרת ותקציר',
  },
  'healthline-pulldown': {
    id: 'healthline-pulldown', publisher: 'Healthline', title: 'Lat pulldown: how to, benefits and variations',
    url: 'https://www.healthline.com/health/fitness/lat-pulldown',
    supports: 'מושכים את המוט אל החזה העליון, ממש מתחת לעצם הבריח', note: 'מקור משני',
  },
  'catalyst-pulldown': {
    id: 'catalyst-pulldown', publisher: 'Catalyst Athletics', title: 'Lat Pulldown To Chest',
    url: 'https://catalystathletics.com/exercise/858/Lat-Pulldown-To-Chest/',
    supports: 'אחיזה רגילה: רחבה מהכתפיים, כמו במתח', note: 'מקור מקצועי משני',
  },
  'nfpt-pulldown': {
    id: 'nfpt-pulldown', publisher: 'National Federation of Professional Trainers', title: 'Proper form for a lat pulldown',
    url: 'https://nfpt.com/proper-form-for-a-lat-pulldown/',
    supports: 'הרפידה צמודה לירכיים כדי שהגוף לא יתרומם מהמושב; בלי תנופה – אם אי אפשר בלי לנדנד, מורידים משקל',
    note: 'מקור מקצועי משני, נקרא דרך תקצירי חיפוש',
  },
  'tomsguide-pulldown': {
    id: 'tomsguide-pulldown', publisher: "Tom's Guide", title: 'How to do lateral pulldowns',
    url: 'https://www.tomsguide.com/uk/how-to/how-to-do-lateral-pulldowns',
    supports: 'שואפים בזמן המשיכה (החזה מתרחב), נושפים כשהמוט עולה', note: 'מקור משני; מקורות אחרים מציעים את ההפך',
  },
  'wiki-machine-fly': {
    id: 'wiki-machine-fly', publisher: 'Wikipedia (מפנה ל־ExRx)', title: 'Machine fly',
    url: 'https://en.wikipedia.org/wiki/Machine_fly',
    supports: 'מכשיר עם ידיות: מקרבים את הידיות כשזווית המרפק קבועה; בגרסת הפק דק דוחפים עם האמות ברפידות',
  },
  'exrx-seated-fly': {
    id: 'exrx-seated-fly', publisher: 'ExRx.net', title: 'Lever Seated Fly',
    url: 'https://exrx.net/WeightExercises/PectoralSternal/LVSeatedFly',
    supports: 'תרגיל מבודד, דחיפה, שריר מטרה: החזה הגדול', note: 'רק ראש הדף נקרא; האתר חסום מכאן',
  },
  'gravitus-pecdeck': {
    id: 'gravitus-pecdeck', publisher: 'Gravitus', title: 'Pec Deck: The Ultimate Guide',
    url: 'https://gravitus.com/guides/exercises/pec-deck',
    supports: 'הידיות בערך בגובה אמצע החזה; המרפקים בערך בגובה הכתפיים; הטווח בא ממתח בשריר ולא ממרחק; משקל כבד מדי פוגע בטכניקה ומעמיס על הכתף',
    note: 'מקור משני',
  },
  'nautilus-mistakes': {
    id: 'nautilus-mistakes', publisher: 'Nautilus Plus', title: 'Common training mistakes',
    url: 'https://www.nautilusplus.com/common-training-mistakes/',
    supports: 'טעויות בפרפר: הידיים הולכות רחוק מדי לאחור, כיפוף המרפקים במהלך התנועה, כתפיים מורמות, רכינה קדימה מהמשענת',
    note: 'מקור מקצועי משני',
  },
  'muscleinsider-pecdeck': {
    id: 'muscleinsider-pecdeck', publisher: 'Muscle Insider', title: 'Pec deck',
    url: 'https://muscleinsider.com/node/487791',
    supports: 'כשהמכשיר מושך את הידיים הרבה מעבר לטווח הרגיל, מפרק הכתף נמתח יותר מדי', note: 'מקור משני',
  },
  'motra-pecdeck': {
    id: 'motra-pecdeck', publisher: 'Motra (Train Fitness)', title: 'Pec Deck',
    url: 'https://motra.com/exercises/pecDeck',
    supports: 'נושפים כשמקרבים את הידיות, שואפים בחזרה', note: 'מקור משני',
  },
  'rocha-2007': {
    id: 'rocha-2007', publisher: 'Revista Brasileira de Medicina do Esporte, 2007', title: 'Rocha Júnior, Gentil et al. – Comparison among the EMG activity of the pectoralis major, anterior deltoid and triceps brachii during the bench press and peck deck exercises',
    url: 'https://scielo.br/j/rbme/a/wZB7qVqH98pXGzH9p4kyg5Q/?lang=en',
    supports: 'פרפר במכשיר מול לחיצת חזה: אותה פעילות בחזה ובכתף הקדמית, פחות יד אחורית',
    note: '13 גברים מאומנים; נקרא דרך תקציר',
  },
  'ace-chest-study': {
    id: 'ace-chest-study', publisher: 'American Council on Exercise (מחקר במימון ACE)', title: 'Top 3 most effective chest exercises',
    url: 'https://www.acefitness.org/certifiednewsarticle/2884/',
    supports: 'הפרפר במכשיר הפעיל את החזה כמעט כמו בנץ פרס (98%); עם רקע של בעיות בכתף עדיף להימנע ממנו',
    note: 'נקרא דרך תקציר',
  },
}

const SAFETY: Line[] = [
  { he: 'כאב חד בכתף, במרפק או בחזה: עוצרים מיד. לא ממשיכים דרך כאב.', src: ['app'] },
  { he: 'כאב שלא עובר: בודקים עם רופא או פיזיותרפיסט, לפני שחוזרים לתרגיל.', src: ['app'] },
]
const pick = (ids: SourceId[]) => ids.map((k) => SOURCES[k])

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
    safety: [...SAFETY, { he: 'בסט כבד: עם שומר (ספוטר) או במתלה עם מוטות ביטחון.', src: ['app'] }],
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
    sources: pick(['nsca-module', 'nsca-proficiency', 'ace-chest-press', 'green-comfort-2007', 'frontiers-2024', 'biolsport-2021', 'bounce', 'muscles', 'app']),
  },

  'close-grip-bench-press': {
    id: 'close-grip-bench-press',
    name: 'בנץ אחיזה צרה',
    sub: 'מוט, ספסל שטוח, ידיים ברוחב הכתפיים',
    nameEn: 'Close-Grip Bench Press',
    aliases: ['בנץ אחיזה צרה', 'בנץ אחיזה צרה רוחב הכתפיים', 'לחיצת חזה באחיזה צרה', 'Close Grip Bench Press'],
    equipment: ['מוט אולימפי', 'ספסל שטוח', 'משקולות', 'מתלה או שומר'],
    muscles: { main: ['יד אחורית (טרייספס)', 'חזה גדול'], helping: ['כתף קדמית'] },
    movement: 'כמו בנץ פרס, אבל הידיים ברוחב הכתפיים והמרפקים קרובים יותר לגוף. יותר עבודה ליד האחורית.',
    setup: [
      { he: 'חמש נקודות מגע: ראש, גב עליון, ישבן על הספסל, ושתי כפות רגליים שטוחות על הרצפה.', src: ['nsca-module'] },
      { he: 'אחיזה סגורה, האגודל סביב המוט, הידיים ברוחב הכתפיים.', src: ['plan', 'mands-cgbp', 'nsca-proficiency'] },
      { he: 'לא צר יותר: ידיים שכמעט נוגעות זו בזו מעמיסות על פרקי הידיים.', src: ['barbend-cgbp'] },
      { he: 'מתחילים כשהמוט מעל הכתפיים והידיים ישרות.', src: ['nsca-module'] },
    ],
    execution: [
      { he: 'מורידים לאט ובשליטה עד נגיעה קלה בחלק התחתון של החזה, מעט מתחת לקו הפטמות.', src: ['strengthlevel-cgbp'] },
      { he: 'המרפקים יורדים קרוב יותר לגוף מאשר בבנץ הרגיל, אבל לא צמודים לצלעות.', src: ['strengthlevel-cgbp', 'barbend-cgbp'] },
      { he: 'האמות כמעט אנכיות, פרקי הידיים ישרים מעל המרפקים.', src: ['strengthlevel-cgbp'] },
      { he: 'דוחפים למעלה עד שהידיים ישרות, והמוט חוזר אל מעל הכתפיים. הישבן נשאר על הספסל.', src: ['nsca-module'] },
    ],
    breathing: [
      { he: 'שואפים לפני הירידה או בזמנה.', src: ['biolsport-2021'] },
      { he: 'שומרים על בטן יציבה בתחתית ובתחילת הדחיפה, ונושפים אחרי החלק הקשה.', src: ['biolsport-2021'] },
    ],
    mistakes: [
      { he: 'אחיזה צרה מדי, ידיים כמעט נוגעות.', src: ['barbend-cgbp'] },
      { he: 'מרפקים נפתחים לצדדים בירידה.', src: ['strengthlevel-cgbp'] },
      { he: 'מרפקים צמודים לגמרי לגוף.', src: ['barbend-cgbp'] },
      { he: 'הקפצת המוט מהחזה.', src: ['bounce'] },
      { he: 'משקל כבד מדי: החזה לוקח את העבודה במקום היד האחורית.', src: ['barbend-cgbp'] },
    ],
    safety: [...SAFETY, { he: 'בסט כבד: עם שומר (ספוטר) או במתלה עם מוטות ביטחון.', src: ['app'] }],
    phases: [
      { id: 'start', label: 'התחלה', from: 0, to: 0.6, cue: 'המוט מעל הכתפיים, ידיים ישרות ברוחב הכתפיים.' },
      { id: 'lower', label: 'ירידה', from: 0.6, to: 2.6, cue: 'מורידים לאט, כשתי שניות. המרפקים קרובים לגוף, לא לצדדים.' },
      { id: 'touch', label: 'נגיעה', from: 2.6, to: 2.95, cue: 'נגיעה קלה בחלק התחתון של החזה. בלי להקפיץ.' },
      { id: 'press', label: 'דחיפה', from: 2.95, to: 3.95, cue: 'דוחפים למעלה ומעט לכיוון הכתפיים. הישבן נשאר על הספסל.' },
      { id: 'finish', label: 'סיום', from: 3.95, to: 4.6, cue: 'ידיים ישרות, המוט שוב מעל הכתפיים. מכאן חזרה נוספת.' },
    ],
    model: {
      url: closeModel,
      duration: 4.6,
      views: {
        side: { pos: [2.75, 0.95, 0.15], target: [0, 0.66, 0.12] },
        front: { pos: [0, 1.9, 2.0], target: [0, 0.7, 0.05] },
        angle: { pos: [1.95, 1.45, 1.75], target: [0, 0.66, 0.1] },
      },
      stills: [
        { src: closeStill1, phase: 'start' },
        { src: closeStill2, phase: 'touch' },
        { src: closeStill3, phase: 'press' },
      ],
      credit: 'הדמות: MakeHuman / MPFB2 (רישיון CC0). התנועה, הציוד והאנימציה נבנו במיוחד עבור הסט הבא, בלי לכידת תנועה ובלי נכסים בתשלום.',
      licence: 'CC0 1.0 (הדמות); קוד הבנייה ב־guide-src',
      checked: [
        'אחיזה: 44 ס״מ, כרוחב מפרקי הכתפיים (44 ס״מ)',
        'בתחתית: הזרוע בזווית של כ־37° מהגוף (בבנץ הרגיל כ־53°), המרפק כ־10 ס״מ מתחת לגובה הספסל',
        'נגיעה: כ־8 ס״מ מתחת לקו הפטמות. האמה כ־10° מהאנך במבט מהצד, כמעט אנכית במבט מלפנים',
        'קצב: 2 שניות ירידה, עצירה קצרה, שנייה דחיפה',
      ],
    },
    confidence: 'high',
    sources: pick(['plan', 'nsca-module', 'nsca-proficiency', 'nasm-cgbp', 'mands-cgbp', 'barbend-cgbp', 'strengthlevel-cgbp', 'barnett-1995', 'lehman-2005', 'biolsport-2021', 'bounce', 'app']),
  },

  'incline-dumbbell-press': {
    id: 'incline-dumbbell-press',
    name: 'חזה עליון עם דאמבלים',
    sub: 'ספסל בשיפוע של כ־30°',
    nameEn: 'Incline Dumbbell Press',
    aliases: ['חזה עליון דאמבלים', 'לחיצת חזה בשיפוע עם דאמבלים', 'Incline Dumbbell Press'],
    equipment: ['שני דאמבלים', 'ספסל מתכוונן'],
    muscles: { main: ['חזה עליון (הראש העליון של החזה הגדול)'], helping: ['שאר החזה', 'כתף קדמית', 'יד אחורית (טרייספס)'] },
    movement: 'יושבים על ספסל בשיפוע, מורידים שני דאמבלים לצדי החזה העליון ודוחפים אותם יחד למעלה.',
    setup: [
      { he: 'ספסל בשיפוע של כ־30°. בין 30° ל־45° העבודה עוברת לחזה העליון; שיפוע תלול יותר הופך את התרגיל לתרגיל כתפיים.', src: ['ijerph-2020', 'hdemg-2022'] },
      { he: 'ראש, גב עליון וישבן על הספסל, שתי כפות הרגליים שטוחות על הרצפה. שכמות אחורה ולמטה, בלי קשת בגב התחתון.', src: ['ace-incline'] },
      { he: 'אחיזה סגורה בכל דאמבל, כפות הידיים כלפי הרגליים.', src: ['ace-incline'] },
      { he: 'מתחילים כשהדאמבלים למעלה, ידיים ישרות מעל הכתפיים.', src: ['ace-incline'] },
    ],
    execution: [
      { he: 'מורידים את שני הדאמבלים יחד, לאט ובשליטה, לצדי החזה העליון ומעט החוצה, עד מתיחה קלה.', src: ['ace-incline', 'exrx-incline-db'] },
      { he: 'האמות כמעט אנכיות, המרפקים מתחת לדאמבלים ולא נפתחים לגמרי לצדדים.', src: ['exrx-incline-db', 'frontiers-2024'] },
      { he: 'דוחפים את שניהם יחד למעלה עד שהידיים ישרות. למעלה הדאמבלים קרובים זה לזה, בלי להתנגש.', src: ['ace-incline'] },
      { he: 'הראש, הגב והישבן נשארים על הספסל לאורך כל החזרה.', src: ['ace-incline'] },
    ],
    breathing: [
      { he: 'שואפים בירידה, נושפים בדחיפה.', src: ['ace-incline'] },
    ],
    mistakes: [
      { he: 'ספסל תלול מדי: התרגיל הופך ללחיצת כתפיים.', src: ['ijerph-2020'] },
      { he: 'קשת בגב התחתון או הרמת הישבן מהספסל.', src: ['ace-incline'] },
      { he: 'מרפקים פתוחים לגמרי לצדדים.', src: ['frontiers-2024'] },
      { he: 'הורדה מהירה ונפילה בתחתית.', src: ['exrx-incline-db'] },
    ],
    safety: [
      ...SAFETY,
      { he: 'בסוף הסט: מורידים את הדאמבלים בשליטה אל הירכיים, לא זורקים אותם לצדדים.', src: ['app'] },
    ],
    phases: [
      { id: 'start', label: 'התחלה', from: 0, to: 0.6, cue: 'דאמבלים למעלה מעל הכתפיים, ידיים ישרות. ראש, גב, ישבן וכפות רגליים במקום.' },
      { id: 'lower', label: 'ירידה', from: 0.6, to: 2.6, cue: 'מורידים יחד, כשתי שניות, לצדי החזה העליון ומעט החוצה.' },
      { id: 'touch', label: 'תחתית', from: 2.6, to: 2.95, cue: 'הדאמבלים בגובה החזה העליון, מתיחה קלה. בלי ליפול.' },
      { id: 'press', label: 'דחיפה', from: 2.95, to: 3.95, cue: 'דוחפים את שניהם יחד למעלה, קרוב זה לזה.' },
      { id: 'finish', label: 'סיום', from: 3.95, to: 4.6, cue: 'ידיים ישרות מעל הכתפיים. מכאן חזרה נוספת.' },
    ],
    model: {
      url: inclineModel,
      duration: 4.6,
      views: {
        side: { pos: [2.9, 1.1, 0.0], target: [0, 0.8, 0.0] },
        front: { pos: [0, 2.05, 2.45], target: [0, 1.0, -0.15] },
        angle: { pos: [2.05, 1.7, 1.6], target: [0, 0.85, -0.1] },
      },
      stills: [
        { src: inclineStill1, phase: 'start' },
        { src: inclineStill2, phase: 'touch' },
        { src: inclineStill3, phase: 'press' },
      ],
      credit: 'הדמות: MakeHuman / MPFB2 (רישיון CC0). התנועה, הציוד והאנימציה נבנו במיוחד עבור הסט הבא, בלי לכידת תנועה ובלי נכסים בתשלום.',
      licence: 'CC0 1.0 (הדמות); קוד הבנייה ב־guide-src',
      checked: [
        'ספסל בשיפוע של 30°',
        'למעלה: הידיים כ־3° מהאנך מעל הכתפיים, המרפקים כמעט ישרים (כ־164°), כ־5 ס״מ בין הדאמבלים',
        'בתחתית: הידיות בגובה החזה העליון, כ־72 ס״מ ביניהן; הזרוע כ־51° מהגוף; האמה כמעט אנכית (פחות מ־8°)',
        'קצב: 2 שניות ירידה, עצירה קצרה, שנייה דחיפה',
      ],
    },
    confidence: 'high',
    sources: pick(['plan', 'ace-incline', 'exrx-incline-db', 'ijerph-2020', 'hdemg-2022', 'barnett-1995', 'saeterbakken-2011', 'frontiers-2024', 'app']),
  },

  'lat-pulldown': {
    id: 'lat-pulldown',
    name: 'משיכה בפולי עליון',
    sub: 'מוט רחב, אחיזה עליונה, אל החזה העליון',
    nameEn: 'Lat Pulldown',
    aliases: ['משיכה בפולי עליון', 'פולי עליון', 'משיכת פולי עליון', 'פולי עליון לחזה', 'Lat Pulldown'],
    equipment: ['מכשיר פולי עליון (כבל עם מוט רחב)', 'מושב עם רפידות לירכיים'],
    muscles: { main: ['גב רחב (לאטס)'], helping: ['יד קדמית', 'כתף אחורית', 'שרירי אמצע הגב (בין השכמות)'] },
    movement: 'יושבים מתחת לכבל, מושכים את המוט מלמעלה אל החזה העליון ומחזירים אותו לאט עד שהידיים ישרות.',
    setup: [
      { he: 'מכוונים את רפידות הירכיים כך שיהיו צמודות לירכיים: הגוף לא מתרומם מהמושב. כפות הרגליים שטוחות על הרצפה.', src: ['nfpt-pulldown'] },
      { he: 'אחיזה עליונה (כפות הידיים קדימה), האגודל סביב המוט, רחבה מהכתפיים, על החלק הישר של המוט.', src: ['catalyst-pulldown', 'lusk-2010', 'signorile-2002'] },
      { he: 'נשענים מעט לאחור, עד כ־30°, ונשארים בזווית הזאת לאורך כל הסט.', src: ['ace-pulldown', 'nfpt-pulldown'] },
      { he: 'מתחילים כשהידיים ישרות למעלה.', src: ['nasm-pulldown'] },
    ],
    execution: [
      { he: 'קודם מורידים את הכתפיים (השכמות למטה), ורק אז מושכים עם המרפקים.', src: ['nasm-pulldown'] },
      { he: 'המרפקים יורדים למטה ומעט לאחור, אל הצלעות. חושבים על משיכה עם הגב, לא עם הידיים.', src: ['nasm-pulldown', 'snyder-2009'] },
      { he: 'המוט יורד מלפני הפנים אל החזה העליון, ממש מתחת לעצם הבריח. החזה נפתח לכיוון המוט.', src: ['healthline-pulldown', 'nasm-pulldown', 'signorile-2002'] },
      { he: 'מחזירים לאט, כשתי שניות, עד שהידיים ישרות. המשקל לא מושך את הידיים למעלה.', src: ['nfpt-pulldown'] },
    ],
    breathing: [
      { he: 'דרך מקובלת: שואפים כשמושכים למטה (החזה מתרחב), נושפים כשהמוט עולה. מקורות אחרים מציעים את ההפך.', src: ['tomsguide-pulldown'] },
      { he: 'העיקר: הגוף יציב, ולא עוצרים את האוויר לאורך כל הסט.', src: ['app'] },
    ],
    mistakes: [
      { he: 'תנופה ונדנוד של הגוף. אם אי אפשר בלי לנדנד, המשקל כבד מדי.', src: ['nfpt-pulldown'] },
      { he: 'נטייה גדולה מדי לאחור, עד שזה הופך לחתירה.', src: ['ace-pulldown'] },
      { he: 'משיכה אל מאחורי הראש.', src: ['signorile-2002'] },
      { he: 'כתפיים מורמות אל האוזניים בתחתית.', src: ['nasm-pulldown'] },
      { he: 'עלייה מהירה: המשקל ״זורק״ את הידיים למעלה.', src: ['nfpt-pulldown'] },
    ],
    safety: [...SAFETY, { he: 'בסוף הסט: מחזירים את המוט למעלה בשליטה לפני שקמים, לא עוזבים אותו באמצע.', src: ['app'] }],
    phases: [
      { id: 'start', label: 'התחלה', from: 0, to: 0.6, cue: 'ידיים ישרות למעלה, ירכיים מתחת לרפידות, נטייה קלה לאחור.' },
      { id: 'pull', label: 'משיכה', from: 0.6, to: 1.6, cue: 'כתפיים למטה, ואז המרפקים יורדים אל הצלעות.' },
      { id: 'squeeze', label: 'למטה', from: 1.6, to: 1.95, cue: 'המוט מול החזה העליון, החזה פתוח. רגע קצר.' },
      { id: 'return', label: 'חזרה', from: 1.95, to: 3.95, cue: 'מחזירים לאט, כשתי שניות. הגוף לא זז.' },
      { id: 'finish', label: 'סיום', from: 3.95, to: 4.6, cue: 'ידיים ישרות למעלה. מכאן חזרה נוספת.' },
    ],
    model: {
      url: pulldownModel,
      duration: 4.6,
      views: {
        side: { pos: [3.1, 1.35, 0.1], target: [0, 1.15, 0.1] },
        front: { pos: [0, 1.55, 3.2], target: [0, 1.15, 0] },
        angle: { pos: [2.3, 1.75, 2.3], target: [0, 1.1, 0] },
      },
      stills: [
        { src: pulldownStill1, phase: 'start' },
        { src: pulldownStill2, phase: 'squeeze' },
        { src: pulldownStill3, phase: 'return' },
      ],
      credit: 'הדמות: MakeHuman / MPFB2 (רישיון CC0). התנועה, הציוד והאנימציה נבנו במיוחד עבור הסט הבא, בלי לכידת תנועה ובלי נכסים בתשלום.',
      licence: 'CC0 1.0 (הדמות); קוד הבנייה ב־guide-src',
      checked: [
        'נטייה לאחור: 20° מהאנך, קבועה לאורך החזרה',
        'אחיזה: 66 ס״מ, פי 1.5 בערך מרוחב מפרקי הכתפיים',
        'למטה: המוט מול החזה העליון, כ־4 ס״מ לפניו; המרפקים כ־20 ס״מ מתחת לכתפיים ומעט מאחוריהן',
        'הכתפיים יורדות כ־7 ס״מ ונסוגות כ־3 ס״מ מלמעלה למטה; המוט עובר כ־6 ס״מ לפני הפנים',
        'קצב: שנייה משיכה, עצירה קצרה, 2 שניות חזרה',
      ],
    },
    confidence: 'high',
    sources: pick(['plan', 'ace-pulldown', 'nasm-pulldown', 'signorile-2002', 'lusk-2010', 'buonsenso-2025', 'snyder-2009', 'healthline-pulldown', 'catalyst-pulldown', 'nfpt-pulldown', 'tomsguide-pulldown', 'app']),
  },

  'pec-deck': {
    id: 'pec-deck',
    name: 'פרפר במכשיר',
    sub: 'ידיות, מרפקים מעט כפופים',
    nameEn: 'Machine Fly (Pec Deck)',
    aliases: ['פרפר במכשיר', 'פרפר מכשיר', 'פק דק', 'Pec Deck', 'Machine Fly', 'Butterfly'],
    equipment: ['מכשיר פרפר (פק דק) עם ידיות', 'מושב ומשענת גב'],
    muscles: { main: ['חזה גדול'], helping: ['כתף קדמית'] },
    movement: 'יושבים עם הגב למשענת, מקרבים את הידיות בקשת עד מול החזה ופותחים לאט עד קו החזה.',
    setup: [
      { he: 'מכוונים את גובה המושב כך שהידיות בגובה אמצע החזה, מעט מתחת לכתפיים.', src: ['gravitus-pecdeck'] },
      { he: 'ראש, גב וישבן על המשענת, כפות הרגליים על הרצפה. החזה פתוח, הכתפיים למטה.', src: ['nautilus-mistakes'] },
      { he: 'אחיזה סגורה בידיות, המרפקים מעט כפופים. הזווית הזאת נשארת קבועה כל הזמן.', src: ['wiki-machine-fly', 'nautilus-mistakes'] },
      { he: 'יש מכשירים עם רפידות למרפקים במקום ידיות: אותה תנועה, דוחפים עם האמות.', src: ['wiki-machine-fly'] },
    ],
    execution: [
      { he: 'מקרבים את שתי הידיות יחד בקשת, עד שהן כמעט נוגעות מול החזה.', src: ['wiki-machine-fly', 'exrx-seated-fly'] },
      { he: 'הזרועות הן שזזות: המרפקים לא נפתחים ולא נסגרים, והידיים לא ״דוחפות״.', src: ['wiki-machine-fly', 'nautilus-mistakes'] },
      { he: 'רגע קצר של כיווץ בחזה, ואז פותחים לאט, כשתי שניות.', src: ['gravitus-pecdeck'] },
      { he: 'פותחים רק עד שהידיים בערך בקו החזה. לא נותנים למכשיר למשוך את הידיים אל מאחורי הגוף.', src: ['nautilus-mistakes', 'muscleinsider-pecdeck'] },
    ],
    breathing: [
      { he: 'נושפים כשמקרבים את הידיות, שואפים כשפותחים.', src: ['motra-pecdeck'] },
    ],
    mistakes: [
      { he: 'פתיחה רחוקה מדי לאחור, מעבר לקו הגוף.', src: ['nautilus-mistakes', 'muscleinsider-pecdeck'] },
      { he: 'כיפוף ויישור המרפקים בזמן התנועה (הופך ללחיצה).', src: ['nautilus-mistakes'] },
      { he: 'כתפיים מורמות, או רכינה קדימה מהמשענת.', src: ['nautilus-mistakes'] },
      { he: 'משקל כבד מדי: הטכניקה נשברת והכתף מקבלת את העומס.', src: ['gravitus-pecdeck'] },
    ],
    safety: [...SAFETY, { he: 'עם רקע של בעיות בכתף: לבדוק עם המאמן לפני התרגיל.', src: ['ace-chest-study'] }],
    phases: [
      { id: 'start', label: 'התחלה', from: 0, to: 0.6, cue: 'הידיים פתוחות בקו החזה, מרפקים מעט כפופים, הגב על המשענת.' },
      { id: 'close', label: 'סגירה', from: 0.6, to: 1.6, cue: 'מקרבים את הידיות בקשת. זווית המרפק לא משתנה.' },
      { id: 'squeeze', label: 'כיווץ', from: 1.6, to: 1.95, cue: 'הידיות כמעט נוגעות מול החזה. רגע קצר.' },
      { id: 'open', label: 'פתיחה', from: 1.95, to: 3.95, cue: 'פותחים לאט, כשתי שניות, רק עד קו החזה.' },
      { id: 'finish', label: 'סיום', from: 3.95, to: 4.6, cue: 'הידיים שוב בקו החזה. מכאן חזרה נוספת.' },
    ],
    model: {
      url: flyModel,
      duration: 4.6,
      views: {
        side: { pos: [3.1, 1.25, 0.25], target: [0, 1.0, 0.25] },
        front: { pos: [0, 1.6, 3.2], target: [0, 1.0, 0.1] },
        angle: { pos: [1.9, 2.3, 2.2], target: [0, 0.95, 0.15] },
      },
      stills: [
        { src: flyStill1, phase: 'start' },
        { src: flyStill2, phase: 'squeeze' },
        { src: flyStill3, phase: 'open' },
      ],
      credit: 'הדמות: MakeHuman / MPFB2 (רישיון CC0). התנועה, הציוד והאנימציה נבנו במיוחד עבור הסט הבא, בלי לכידת תנועה ובלי נכסים בתשלום.',
      licence: 'CC0 1.0 (הדמות); קוד הבנייה ב־guide-src',
      checked: [
        'הידיות בגובה קו הפטמות (אמצע החזה), 8 ס״מ מתחת למפרקי הכתפיים',
        'המרפק כפוף מעט (155°) ונשאר באותה זווית לאורך כל החזרה',
        'התחלה: הידיים 8° לפני קו הכתפיים, לא מאחוריו. סוף: 14 ס״מ בין מרכזי הידיות',
        'כל ידית סובבת סביב ציר אנכי שעובר דרך מפרק הכתף',
        'קצב: שנייה סגירה, עצירה קצרה, 2 שניות פתיחה',
      ],
    },
    confidence: 'high',
    sources: pick(['plan', 'wiki-machine-fly', 'exrx-seated-fly', 'gravitus-pecdeck', 'nautilus-mistakes', 'muscleinsider-pecdeck', 'motra-pecdeck', 'rocha-2007', 'ace-chest-study', 'app']),
  },
}
