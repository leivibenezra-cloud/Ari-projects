// Everything the page shows that is not one of the 30 original tasks.
// The tasks, week names and the first 12 writing prompts come verbatim from original-content.js.
import { TASKS, PHASES, PROMPTS } from "./original-content.js";

// Typography only: em/en dashes become a plain hyphen (owner's Hebrew rule). Words are untouched.
export const tidy = (s) => String(s).replace(/\s—\s/g, " - ").replace(/[—–]/g, "-");

// "1. foo 2. bar 3. baz" -> ["foo","bar","baz"]. Looks for the exact next number only,
// so "מ-1 עד 10." inside a step never splits it.
export function splitSteps(s) {
  s = tidy(s);
  if (!s.startsWith("1. ")) return [s];
  const out = [];
  let start = 3, n = 1;
  for (;;) {
    const marker = " " + (n + 1) + ". ";
    const next = s.indexOf(marker, start);
    if (next < 0) { out.push(s.slice(start).trim()); break; }
    out.push(s.slice(start, next).trim());
    start = next + marker.length;
    n++;
  }
  return out;
}

export const tasks = TASKS.map(([title, goal, time, steps, done], i) => ({
  n: i + 1,
  title: tidy(title),
  goal: tidy(goal),
  time: tidy(time),
  steps: splitSteps(steps),
  done: tidy(done),
}));

const phaseName = (i) => tidy(PHASES[i].split("·")[1] || PHASES[i]).trim();

// Photo dimensions (the 800w file); the 1600w file has the same ratio.
export const IMG = {
  hero: [800, 533], "w1-dock": [800, 505], "w1-pen": [800, 601], "w1-sea": [800, 533],
  "w2-gym": [800, 533], "w2-run": [800, 533], "w2-barber": [800, 533], "w2-suit": [800, 533],
  "w3-talk": [800, 533], "w3-coffee": [800, 533], "w3-dinner": [800, 533],
  "w4-road": [800, 1200], "w4-hikers": [800, 534], "w4-climb": [800, 578],
  journal: [800, 533], "calm-beach": [800, 532], "calm-forest": [800, 533], finish: [800, 533],
};

// Week 4 runs to day 30, as in the owner's outline (the original left days 29-30 without a header).
export const weeks = [
  {
    n: 1, from: 1, to: 7, name: phaseName(0),
    lead: "השבוע לא מתקנים כלום. מסתכלים. מי נמצא סביבך, מה מפעיל אותך, ומה אתה בכלל רוצה מהחודש הזה.",
    aim: "לראות את המצב כמו שהוא, בלי לייפות ובלי להלקות את עצמך.",
    img: "w1-dock", alt: "אדם יושב לבד על מזח מול אגם הררי שקט",
    inserts: {
      3: { kind: "side", img: "w1-pen", alt: "יד כותבת בעט נובע על דף שורות",
           cap: "ביום 1 וביום 6 כותבים. ביד, אם אפשר. מחברת של עשרה שקלים מספיקה, לא צריך להשקיע בנייר מיוחד." },
      5: { kind: "wide", img: "w1-sea", alt: "אדם עומד לבד על קו המים בשקיעה, השמיים משתקפים בים",
           cap: "יום 5 מבקש הודעה אחת לאדם בטוח. לא נאום, לא מגילה. הודעה." },
    },
  },
  {
    n: 2, from: 8, to: 14, name: phaseName(1),
    lead: "גוף, סדר, תחביב ויציאה לבד. דברים קטנים שאתה עושה בשביל עצמך, ושמוכיחים לך שאתה עומד במה שהבטחת.",
    aim: "לבנות אמון בעצמך דרך מעשים. מחשבות כבר היו לך מספיק.",
    img: "w2-gym", alt: "גבר מתאמן עם משקולות בחדר כושר",
    inserts: {
      9: { kind: "wide", img: "w2-run", alt: "שלושה רצים בצללית על כביש בשעת בוקר מוקדמת",
           cap: "יום 10: קצב שמאפשר לדבר. מתנשף? האט. אין פה מדליות." },
      11: { kind: "pair", img: "w2-barber", alt: "גבר במספרה מקבל גילוח", img2: "w2-suit", alt2: "גבר מכפתר ז'קט כהה",
            cap: "יום 11: מקלחת, בגדים שנעים לך בהם ופינה אחת מסודרת. לא מהפך, רק להרגיש שוב בן אדם." },
    },
  },
  {
    n: 3, from: 15, to: 21, name: phaseName(2),
    lead: "לדעת מה מגיע לך, להגיד את זה בקול, ולבלות עם אנשים שלידם לא צריך להתאמץ.",
    aim: "להפוך גבול מרעיון יפה לפעולה אחת אמיתית.",
    img: "w3-talk", alt: "חבורת אנשים משוחחים וצוחקים סביב שולחן בבר",
    inserts: {
      17: { kind: "side", img: "w3-coffee", alt: "שתי ידיים משיקות כוסות קפה מעל שולחן",
            cap: "יום 17: מי יוזם, מי מקשיב, מי מתאמץ. קשר שמחזיק רק צד אחד הוא לא קשר, הוא התנדבות." },
      20: { kind: "wide", img: "w3-dinner", alt: "חברים יושבים לארוחה משותפת וצוחקים",
            cap: "יום 21: זמן עם אנשים שלידם אפשר להוריד את המסכה, ואת הבטן." },
    },
  },
  {
    n: 4, from: 22, to: 30, name: phaseName(3),
    lead: "מטרה, שגרה, משהו חדש ללמוד, ותוכנית לימים שבהם הכול נופל. ובסוף, מבט אחורה על מה שעברת.",
    aim: "לצאת מהחודש עם כיוון, שגרה ותוכנית חירום משלך.",
    img: "w4-road", alt: "כביש ארוך שנמתח בין צוקי סלע אדומים לעבר הר",
    inserts: {
      24: { kind: "wide", img: "w4-hikers", alt: "שני מטיילים עם תרמילים הולכים בשביל הררי",
            cap: "יום 22: מטרה אחת שאין לה שום קשר לזוגיות. כן, אפשר גם חיים." },
      28: { kind: "side", img: "w4-climb", alt: "מטפס תלוי על צוק סלע מעל נוף פתוח",
            cap: "יום 29: תוכנית ליום קשה כותבים ביום טוב. ביום קשה כבר לא יהיה לך כוח." },
    },
  },
];

// The 12 original prompts first, then four from the owner's brief.
export const prompts = PROMPTS.map(([q, hint]) => ({ q: tidy(q), hint: tidy(hint) })).concat([
  { q: "מה עשיתי היום בשביל עצמי?", hint: "גם דבר קטן: ארוחה אמיתית, הליכה, שעה בלי טלפון. קפה בעמידה מול המקרר לא נחשב." },
  { q: "איזה גבול שמרתי?", hint: "איפה אמרת לא, או לפחות לא אמרת כן באוטומט? איך זה הרגיש בגוף?" },
  { q: "מתי הרגשתי שאני חוזר לעצמי?", hint: "רגע אחד שבו היית אתה, בלי לבדוק איך זה נראה מבחוץ." },
  { q: "מה אני רוצה לזכור מהיום הזה?", hint: "משפט, מקום, אדם. משהו שתרצה לקרוא שוב בעוד חודש, כשתשכח שהיה לך יום כזה." },
]);

export const moods = ["כבד", "עצוב", "מבולבל", "כועס", "רגוע", "טוב", "חזק"];

// ids are stored; labels can change freely.
export const habits = [
  { id: "move", label: "זזתי, אפילו הליכה" },
  { id: "water", label: "שתיתי מים" },
  { id: "sleep", label: "ישנתי כמו בן אדם" },
  { id: "food", label: "אכלתי ארוחה אמיתית" },
  { id: "me", label: "עשיתי משהו בשבילי" },
  { id: "friend", label: "דיברתי עם חבר" },
  { id: "feel", label: "אמרתי או כתבתי מה אני מרגיש" },
  { id: "task", label: "עשיתי את משימת היום" },
];
// The original site's five checkboxes, by index.
export const legacyHabitIds = ["water", "move", "food", "feel", "me"];

// Hard-day kit. A joke is allowed only in an opening line, and never in the anxiety, lonely or "not enough" guides.
export const guides = [
  {
    id: "miss", title: "מתגעגע למישהו שלא היה טוב בשבילי",
    steps: [
      "געגוע הוא לא הוכחה שצריך לחזור. לפעמים מתגעגעים לתחושה, להרגל או לתקווה, ולא לבן אדם. והמוח עורך: הוא שומר רק את הקטעים הטובים.",
      "כתוב שלושה דברים שקרו בקשר בפועל. לא מה שקיווית שיקרה.",
      "תן לגל עשר דקות. געגוע עולה ויורד, הוא לא נשאר בשיא.",
      "פתח את הרשימה שכתבת ביום 15, הסטנדרטים שלך, וקרא אותה בקול.",
    ],
  },
  {
    id: "text", title: "כשבא לך לשלוח הודעה למישהו שפגע בך", original: true,
    steps: [
      "הנח את הטלפון. עשר דקות. אל תחליט מתוך סערה.",
      "כתוב את ההודעה בטיוטה, לא בצ'אט. טיוטה אפשר למחוק, ״נשלח״ אי אפשר.",
      "שאל את עצמך: מה אני מקווה לקבל מהתגובה?",
      "דבר עם אדם בטוח או צא לסיבוב קצר.",
      "חזור להחלטה רק כשהגוף נרגע.",
    ],
  },
  {
    id: "anxiety", title: "כשמגיע גל של חרדה",
    steps: [
      "נשימה: שאיפה בספירה עד 4, עצירה עד 4, נשיפה ארוכה עד 6. חמש פעמים.",
      "חמש, ארבע, שלוש: חמישה דברים שאתה רואה, ארבעה שאתה שומע, שלושה שאתה נוגע בהם.",
      "מים קרים על הפנים או על פרקי הידיים.",
      "הליכה של עשר דקות, אפילו בתוך הבית.",
      "תגיד לעצמך: זה גל, והוא עובר. בינתיים לא מחליטים כלום.",
    ],
  },
  {
    id: "alone", title: "כשאני מרגיש לבד",
    steps: [
      "בדידות היא סימן שצריך קשר. היא לא הוכחה שאף אחד לא רוצה אותך.",
      "שלח הודעה קצרה לאדם אחד מהרשימה של יום 5.",
      "צא למקום שיש בו אנשים, גם בלי לדבר עם אף אחד: בית קפה, פארק, חדר כושר.",
      "קבע מפגש אחד לשבוע הקרוב, גם קטן.",
    ],
  },
  {
    id: "enough", title: "כשאתה מרגיש שאתה לא מספיק", original: true,
    steps: [
      "תן שם לרגש במקום להילחם בו.",
      "הזכר לעצמך שרגש הוא לא עובדה.",
      "כתוב שלוש עובדות שמראות מה כן יש בך.",
      "עשה פעולה קטנה שמחזירה לך שליטה.",
      "אל תמדוד את הערך שלך לפי היחס של אדם אחר.",
    ],
  },
  {
    id: "blame", title: "להפסיק להאשים את עצמי",
    steps: [
      "הפרד בין אחריות לאשמה. אחריות שואלת מה אני לומד. אשמה רק מענישה.",
      "כתוב מה היה בשליטה שלך ומה לא. רוב מה שקרה בקשר לא היה רק שלך.",
      "דבר לעצמך כמו שהיית מדבר לחבר טוב, כמו במכתב של יום 26.",
      "טעית? תקן מה שאפשר והמשך. אין צורך לשלם על זה כל יום מחדש.",
    ],
  },
];

export const ironRule = "לא מקבלים החלטות גדולות ביום שבו אתה מרגיש שבור. החלטות גדולות מחכות ליום רגיל.";
