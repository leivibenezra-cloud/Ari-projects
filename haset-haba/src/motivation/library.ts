/* The motivation library. Content only: no UI here.
   To add a message: append a line in the right block with a new, never-reused id.
   kind:
     'original' – written for this app.
     'research' – an original line that puts a research finding into words; `source` says which.
     'quote'    – a verified quotation. `en` holds the original wording only where it was confirmed
                  verbatim; otherwise `note` says what was checked. Public-domain texts are preferred;
                  quotes by living people carry `rights` so they can be cleared before any commercial use.
   calm: safe to show in recovery / injury mode and on missed days (no "push harder" pressure). */
import type { SourceKey } from './sources'

export type Ctx = 'open' | 'start' | 'set' | 'rest' | 'exercise' | 'workout' | 'missed' | 'week' | 'pr'
export type Cat =
  | 'discipline' | 'toughness' | 'consistency' | 'strength' | 'confidence'
  | 'transformation' | 'recovery' | 'competition' | 'restart' | 'finish'
export type Kind = 'original' | 'research' | 'quote'

export type Msg = {
  id: string
  he: string
  cat: Cat
  ctx: Ctx[]
  kind: Kind
  calm?: boolean
  source?: SourceKey
  en?: string
  author?: string
  ref?: string
  url?: string
  rights?: string
  note?: string
}

const o = (id: string, cat: Cat, ctx: Ctx[], he: string, calm = false): Msg => ({ id, he, cat, ctx, kind: 'original', calm })
const r = (id: string, cat: Cat, ctx: Ctx[], he: string, source: SourceKey, calm = false): Msg => ({ id, he, cat, ctx, kind: 'research', source, calm })

export const CATEGORY_LABEL: Record<Cat, string> = {
  discipline: 'משמעת', toughness: 'חוסן', consistency: 'עקביות', strength: 'כוח', confidence: 'ביטחון',
  transformation: 'שינוי', recovery: 'התאוששות', competition: 'תחרות', restart: 'לחזור', finish: 'לסיים',
}

export const LIBRARY: Msg[] = [
  /* ---------- opening the app: the message of the day ---------- */
  o('op-01', 'discipline', ['open'], 'אף אחד לא יזכור אם היה לך חשק. יזכרו שבאת.'),
  o('op-02', 'discipline', ['open', 'start'], 'החשק מגיע אחרי שמתחילים, לא לפני.'),
  o('op-03', 'discipline', ['open'], 'לא צריך להרגיש מוכן. צריך להיות שם.'),
  o('op-04', 'discipline', ['open'], 'היום לא צריך להיות מושלם. הוא צריך להיות ספור.'),
  r('op-05', 'discipline', ['open'], 'משמעת היא להחליט פעם אחת, ולא להתווכח עם עצמך כל בוקר מחדש.', 'galla2015'),
  o('op-06', 'discipline', ['open', 'start'], 'התוכנית כבר כתובה. נשאר רק לבצע אותה.'),
  o('op-07', 'discipline', ['open'], 'לא צריך מוטיבציה. צריך שעה פנויה וזוג נעליים.'),
  o('op-08', 'consistency', ['open', 'week'], 'שבוע טוב אחד לא משנה גוף. חמישים שבועות טובים כן.'),
  o('op-09', 'consistency', ['open', 'week'], 'הסוד משעמם: אותו דבר, שוב ושוב, הרבה זמן.'),
  o('op-10', 'consistency', ['open', 'week'], 'התקדמות נראית קטנה מקרוב וענקית מרחוק.', true),
  o('op-11', 'consistency', ['open'], 'אל תשפוט את התוכנית לפי יום אחד. תשפוט אותה לפי חודשים.', true),
  r('op-12', 'consistency', ['open', 'week'], 'מה שאתה עושה ברוב הימים חשוב יותר ממה שאתה עושה לפעמים.', 'lally2010', true),
  o('op-13', 'strength', ['open'], 'כוח לא מקבלים. בונים אותו, קילו אחרי קילו.'),
  o('op-14', 'strength', ['open', 'start'], 'המוט לא יודע מי אתה. הוא יודע רק כמה הרמת.'),
  o('op-15', 'strength', ['open'], 'הגוף זוכר כל חזרה, גם את אלה שאף אחד לא ראה.', true),
  r('op-16', 'confidence', ['open', 'week'], 'כל אימון שסיימת הוא הוכחה. כבר יש לך הרבה הוכחות.', 'bandura', true),
  o('op-17', 'confidence', ['open'], 'כבר עשית דברים קשים מזה. תיזכר בהם.'),
  r('op-18', 'confidence', ['open'], 'ביטחון לא נולד מדיבורים. הוא נולד מחזרות.', 'bandura'),
  o('op-19', 'transformation', ['open'], 'הגרסה הבאה שלך נבנית בדיוק מהימים הרגילים האלה.', true),
  o('op-20', 'transformation', ['open'], 'לא צריך להיות אדם אחר. צריך להיות קצת יותר מאתמול.', true),
  o('op-21', 'transformation', ['open', 'week'], 'השינוי לא קורה באימון אחד. הוא קורה כי לא הפסקת.', true),
  o('op-22', 'competition', ['open', 'start'], 'היריב היחיד שמחכה לך היום הוא מי שהיית בשבוע שעבר.'),
  o('op-23', 'competition', ['open'], 'לנצח את אתמול. זה מספיק להיום.'),
  o('op-24', 'toughness', ['open'], 'קשה זה לא סימן לעצור. קשה זה סימן שזה עובד.'),
  o('op-25', 'toughness', ['open'], 'הנוח לא בנה אף אחד.'),
  o('op-26', 'finish', ['open'], 'תתחיל רק מה שתסיים. ותסיים את מה שהתחלת.'),
  o('op-27', 'competition', ['open'], 'לא צריך קהל כדי להתחרות. מספיק מראה.'),
  o('op-28', 'confidence', ['open', 'start'], 'לא צריך להאמין בעצמך כדי להתחיל. מתחילים, והאמונה מגיעה.'),
  o('op-29', 'transformation', ['open'], 'בעוד שנה תגיד תודה על הבוקר הזה.', true),
  r('op-30', 'transformation', ['open', 'week'], 'הגוף משתנה בקצב של הרגלים, לא בקצב של החלטות.', 'lally2010', true),
  o('op-31', 'strength', ['open'], 'החזק הוא לא מי שלא מתעייף. הוא מי שממשיך כשהוא עייף.'),
  o('op-32', 'strength', ['open'], 'כוח הוא סבלנות שמחזיקה מוט.', true),
  r('op-33', 'discipline', ['open'], 'מי שנראה ממושמע בדרך כלל לא נלחם בעצמו כל יום. הוא בנה הרגל שנלחם בשבילו.', 'galla2015'),
  r('op-34', 'discipline', ['open'], 'מטרה מדויקת מנצחת "לעשות כמיטב יכולתי". התוכנית שלך מדויקת.', 'locke2002'),

  /* ---------- starting a workout: showing up ---------- */
  o('st-01', 'discipline', ['start'], 'הגעת. החלק הכי קשה כבר מאחוריך.'),
  o('st-02', 'discipline', ['start'], 'סט ראשון. בלי להסתכל על כל הרשימה.'),
  o('st-03', 'finish', ['start'], 'להתחיל בשקט, לסיים חזק.'),
  o('st-04', 'discipline', ['start'], 'עכשיו זה רק אתה והמוט.'),
  o('st-05', 'discipline', ['start'], 'הטלפון יכול לחכות. הסט לא.'),
  o('st-06', 'discipline', ['start'], 'בחרת להיות פה. עכשיו תהיה פה באמת.'),
  o('st-07', 'recovery', ['start'], 'חימום טוב הוא לא בזבוז זמן. הוא ביטוח.', true),
  o('st-08', 'confidence', ['start'], 'התוכנית אומרת מה. אתה מחליט איך.'),
  o('st-09', 'discipline', ['start'], 'שעה אחת, בלי תירוצים.'),
  o('st-10', 'toughness', ['start'], 'אל תחשוב על כל האימון. תחשוב על החזרה הראשונה.', true),
  o('st-11', 'transformation', ['start'], 'היום בונים עוד שכבה.'),
  o('st-12', 'discipline', ['start'], 'אף אחד לא יעשה את זה במקומך. וזה בדיוק העניין.'),
  o('st-13', 'discipline', ['start'], 'את כל היום תשאיר בחוץ. פה יש עבודה.'),
  o('st-14', 'finish', ['start'], 'המטרה היום: לבצע את מה שכתוב, בטכניקה נקייה.', true),
  r('st-15', 'discipline', ['start'], 'תוכנית פשוטה: נכנסת לחדר הכושר, מתחילים בתרגיל הראשון. בלי דיון.', 'gollwitzer2006'),
  o('st-16', 'discipline', ['start'], 'הגוף מתחמם. הראש מתמקד.', true),
  o('st-17', 'discipline', ['start'], 'זה הזמן שלך. אל תמסור אותו לאף אחד.'),
  o('st-18', 'confidence', ['start'], 'הכי טוב שלך היום, לא הכי טוב שלך אי פעם.', true),
  o('st-19', 'finish', ['start'], 'כל אימון נראה ארוך בהתחלה. ואז הוא עובר.', true),
  r('st-20', 'toughness', ['start'], 'תחליט עכשיו מה תגיד לעצמך כשיהיה קשה. ככה זה יחכה לך מוכן.', 'gollwitzer2006'),

  /* ---------- between sets: short and sharp ---------- */
  o('se-01', 'toughness', ['set'], 'עוד אחת. רק עוד אחת.'),
  o('se-02', 'toughness', ['set'], 'נשימה. אחיזה. לדחוף.'),
  o('se-03', 'toughness', ['set'], 'החזרה הקשה היא זו שבונה.'),
  o('se-04', 'strength', ['set'], 'לאט בירידה, חזק בעלייה.', true),
  r('se-05', 'toughness', ['set'], 'הראש מוותר לפני הגוף.', 'blanchfield2014'),
  o('se-06', 'finish', ['set'], 'תסיים את הסט כמו שהתחלת אותו.'),
  o('se-07', 'strength', ['set'], 'טכניקה לפני משקל.', true),
  o('se-08', 'toughness', ['set'], 'אל תספור את הכאב. תספור חזרות.'),
  o('se-09', 'toughness', ['set'], 'זה בדיוק הסט שבשבילו באת.'),
  o('se-10', 'strength', ['set'], 'חזק. נקי. עוד אחת.'),
  o('se-11', 'strength', ['set'], 'תרגיש את השריר, לא את המשקל.', true),
  o('se-12', 'toughness', ['set'], 'הסט נגמר. התוצאה נשארת.'),
  o('se-13', 'competition', ['set'], 'תעשה אותו כאילו מישהו מסתכל.'),
  o('se-14', 'toughness', ['set'], 'שורף? זה עובד.'),
  o('se-15', 'strength', ['set'], 'שליטה מלאה. בלי לזרוק.', true),
  o('se-16', 'discipline', ['set'], 'עכשיו לא חושבים. עושים.'),
  o('se-17', 'finish', ['set'], 'כבר עשית חצי.'),
  r('se-18', 'confidence', ['set'], 'תדבר לעצמך כמו מאמן, לא כמו מבקר.', 'hatzigeorgiadis2011', true),
  r('se-19', 'toughness', ['set'], 'יש בך יותר ממה שמרגיש עכשיו.', 'blanchfield2014'),
  o('se-20', 'finish', ['set'], 'החזרות האחרונות הן אלה שנספרות.'),
  o('se-21', 'strength', ['set'], 'נשיפה בדחיפה.', true),
  o('se-22', 'consistency', ['set'], 'אף סט לא הולך לפח.'),
  o('se-23', 'toughness', ['set'], 'באמצע הסט אתה חזק ממה שחשבת בתחילתו.'),
  o('se-24', 'toughness', ['set'], 'קשה? טוב. ככה זה אמור להרגיש.'),
  o('se-25', 'strength', ['set'], 'לא מהר. מדויק.', true),
  r('se-26', 'toughness', ['set'], 'הקול שאומר "די" טועה הרבה פעמים.', 'blanchfield2014'),
  o('se-27', 'strength', ['set'], 'שתי חזרות נקיות שוות יותר מחמש עקומות.', true),
  o('se-28', 'toughness', ['set'], 'במקום הקשה. שם זה קורה.'),
  o('se-29', 'toughness', ['set'], 'להחזיק. עוד שנייה.'),
  o('se-30', 'finish', ['set'], 'תן לסט הזה את כל מה שיש לך עכשיו.'),
  o('se-31', 'finish', ['set'], 'כולם חזקים בתרגיל הראשון. המבחן הוא באחרון.'),
  o('se-32', 'finish', ['set'], 'רוב האנשים מאטים בסוף. תהיה מהאחרים.'),
  r('se-33', 'confidence', ['set'], 'מילה אחת לפני הסט: "חזק". זה עובד.', 'hatzigeorgiadis2011'),

  /* ---------- rest: patience ---------- */
  o('re-01', 'recovery', ['rest'], 'תנשום. המנוחה היא חלק מהסט הבא.', true),
  o('re-02', 'recovery', ['rest'], 'הדופק יורד, הכוח חוזר.', true),
  o('re-03', 'recovery', ['rest'], 'לא ממהרים. השריר צריך את השניות האלה.', true),
  o('re-04', 'recovery', ['rest'], 'המנוחה היא לא הפסקה מהאימון. היא חלק ממנו.', true),
  o('re-05', 'recovery', ['rest'], 'לשתות. לנער את הידיים. לחזור.', true),
  o('re-06', 'confidence', ['rest'], 'תחשוב על החזרה הראשונה של הסט הבא, לא על האחרונה של הקודם.', true),
  o('re-07', 'recovery', ['rest'], 'שלוש נשימות עמוקות. זה הכול.', true),
  o('re-08', 'recovery', ['rest'], 'הסט הקודם מאחוריך. תשחרר אותו.', true),
  o('re-09', 'discipline', ['rest'], 'הטלפון ביד? רק בשביל הטיימר.', true),
  o('re-10', 'recovery', ['rest'], 'מנוחה טובה, סט טוב.', true),
  o('re-11', 'confidence', ['rest'], 'תסתכל על המוט בלי לפחד ממנו.', true),
  o('re-12', 'recovery', ['rest'], 'הגוף מתאושש מהר יותר ממה שהראש מאמין.', true),
  o('re-13', 'confidence', ['rest'], 'תדמיין את הסט הבא עובר נקי.', true),
  o('re-14', 'recovery', ['rest'], 'תרגיש את השריר שעבד. ככה יודעים שהוא עבד.', true),
  o('re-15', 'discipline', ['rest'], 'עוד רגע. תהיה מוכן כשהטיימר נגמר.', true),
  o('re-16', 'discipline', ['rest'], 'זה לא הזמן להודעות. זה הזמן לחזור לעצמך.', true),
  o('re-17', 'recovery', ['rest'], 'כתפיים רפויות, נשימה איטית.', true),
  o('re-18', 'recovery', ['rest'], 'נחים לא כי חלשים. נחים כדי לחזור חזקים.', true),
  o('re-19', 'recovery', ['rest'], 'לסבלנות יש משקל. היא מורידה טעויות.', true),
  o('re-20', 'recovery', ['rest'], 'תן לגוף לאסוף את עצמו.', true),
  o('re-21', 'recovery', ['rest'], 'מנוחה אמיתית: לשבת, לנשום, לא לנתח.', true),
  r('re-22', 'confidence', ['rest'], 'תגיד לעצמך משפט אחד קצר לסט הבא. משפט, לא נאום.', 'hatzigeorgiadis2011', true),

  /* ---------- an exercise is done ---------- */
  o('ex-01', 'finish', ['exercise'], 'תרגיל אחד סגור. אחד פחות.', true),
  o('ex-02', 'consistency', ['exercise'], 'זה נכנס לבנק.', true),
  o('ex-03', 'finish', ['exercise'], 'סגרת את זה נקי.', true),
  o('ex-04', 'finish', ['exercise'], 'עוד חלק מהעבודה מאחוריך.', true),
  o('ex-05', 'consistency', ['exercise'], 'אתה מתקדם ברשימה, והגוף מתקדם איתך.', true),
  o('ex-06', 'finish', ['exercise'], 'היה טוב. הבא בתור.', true),
  o('ex-07', 'finish', ['exercise'], 'התרגיל הזה מאחוריך. אל תסתכל אחורה.', true),
  r('ex-08', 'consistency', ['exercise'], 'כל וי ברשימה הוא התקדמות קטנה. ואין מניע חזק יותר מהתקדמות.', 'amabile2011', true),
  o('ex-09', 'strength', ['exercise'], 'הגוף רשם את זה. גם אנחנו.', true),
  o('ex-10', 'consistency', ['exercise'], 'סט אחרי סט. ככה בונים.', true),
  o('ex-11', 'discipline', ['exercise'], 'בלי לחגוג יותר מדי. ישר לבא.'),
  o('ex-12', 'finish', ['exercise'], 'עוד מקטע של התוכנית סגור.', true),
  o('ex-13', 'consistency', ['exercise'], 'מה שסימנת עכשיו יופיע בגרף שלך.', true),
  o('ex-14', 'consistency', ['exercise'], 'ככה נראית התקדמות: מסודרת, משעממת ואמיתית.', true),
  o('ex-15', 'finish', ['exercise'], 'תרגיל סגור. הראש כבר בבא.', true),

  /* ---------- the whole workout is done ---------- */
  o('wd-01', 'finish', ['workout'], 'סיימת. ככה נראים אנשים שמגיעים לאן שהם רוצים.', true),
  o('wd-02', 'transformation', ['workout'], 'היום הוספת עוד לבנה. מחר הגוף מתחיל לבנות איתה.', true),
  o('wd-03', 'discipline', ['workout'], 'לא חיכית לחשק. פשוט עשית.', true),
  o('wd-04', 'discipline', ['workout'], 'זה היה אימון שבחרת לא לוותר עליו.', true),
  r('wd-05', 'recovery', ['workout'], 'האימון נגמר. עכשיו מתחילה הבנייה: אוכל, מים, שינה.', 'mah2011', true),
  o('wd-06', 'finish', ['workout'], 'סיימת את מה שהתחלת. זה ההרגל שמשנה הכול.', true),
  o('wd-07', 'confidence', ['workout'], 'את האימון הזה אף אחד לא יכול לקחת ממך.', true),
  o('wd-08', 'consistency', ['workout'], 'היום נספר. עוד יום כזה, ועוד אחד.', true),
  o('wd-09', 'transformation', ['workout'], 'אתה יוצא מפה קצת אחר ממי שנכנס.', true),
  o('wd-10', 'finish', ['workout'], 'זה לא היה חייב להיות מושלם. זה היה חייב להיעשות. וזה נעשה.', true),
  o('wd-11', 'confidence', ['workout'], 'תזכור את ההרגשה הזאת. תצטרך אותה בבוקר הקשה הבא.', true),
  o('wd-12', 'recovery', ['workout'], 'הגוף עבד. עכשיו תן לו לבנות.', true),
  o('wd-13', 'transformation', ['workout'], 'עוד אימון בדרך לגרסה שאתה מכוון אליה.', true),
  o('wd-14', 'finish', ['workout'], 'סיימת חזק. ככה זוכרים אימון.', true),
  o('wd-15', 'consistency', ['workout'], 'זה בדיוק היום שבזכותו התוצאות יגיעו.', true),
  o('wd-16', 'recovery', ['workout'], 'תגיד תודה לגוף. ותאכיל אותו טוב.', true),
  r('wd-17', 'confidence', ['workout'], 'עוד הוכחה שאתה מסוגל. ההוכחות האלה הן מה שבונה ביטחון.', 'bandura', true),

  /* ---------- a missed workout: come back, no guilt ---------- */
  o('mi-01', 'restart', ['missed'], 'פספסת אימון. זה קורה לכולם. מה שחשוב זה האימון הבא.', true),
  r('mi-02', 'restart', ['missed'], 'יום אחד לא מוחק הרגל. מה שמוחק הרגל זה לא לחזור.', 'lally2010', true),
  o('mi-03', 'restart', ['missed'], 'אין מה להשלים. רק להמשיך.', true),
  o('mi-04', 'restart', ['missed', 'open'], 'אתה לא מתחיל מאפס. כל מה שבנית עדיין שם.', true),
  o('mi-05', 'restart', ['missed'], 'בלי אשמה ובלי חשבונות. אימון אחד, וחזרת.', true),
  o('mi-06', 'restart', ['missed'], 'החיים קרו. עכשיו חוזרים לתוכנית.', true),
  o('mi-07', 'restart', ['missed'], 'לא צריך שבוע מושלם. צריך את האימון הבא.', true),
  r('mi-08', 'restart', ['missed'], 'תדבר לעצמך כמו שהיית מדבר לחבר שפספס אימון.', 'breines2012', true),
  o('mi-09', 'restart', ['missed'], 'הדרך חזרה קצרה ממה שנראה. היא סט אחד.', true),
  o('mi-10', 'restart', ['missed'], 'התוכנית לא כועסת. היא מחכה.', true),
  r('mi-11', 'restart', ['missed'], 'הגוף לא שכח כלום ביום אחד.', 'lally2010', true),
  r('mi-12', 'restart', ['missed', 'open'], 'כל יום יכול להיות נקודת התחלה. גם היום.', 'dai2014', true),
  r('mi-13', 'restart', ['missed'], 'תבחר יום, תקרא לו "מתחילים מחדש", ותגיע.', 'dai2014', true),
  o('mi-14', 'consistency', ['missed'], 'מה שעשית בחודשים האחרונים חשוב יותר מיום אחד.', true),
  o('mi-15', 'restart', ['missed'], 'אל תעניש את עצמך באימון כפול. תחזור לקצב.', true),
  o('mi-16', 'restart', ['missed'], 'הפספוס הוא פרט. החזרה היא הסיפור.', true),
  o('mi-17', 'restart', ['missed'], 'לחזור אחרי הפסקה זה כישרון. גם עליו מתאמנים.', true),
  r('mi-18', 'restart', ['missed'], 'ביקורת עצמית מקטינה. סבלנות עצמית מחזירה לעבודה.', 'breines2012', true),

  /* ---------- looking at progress ---------- */
  o('wk-01', 'consistency', ['week'], 'המספרים כאן לא נוצרו ביום אחד. הם נוצרו מהופעות.', true),
  o('wk-02', 'consistency', ['week'], 'התקדמות אמיתית היא קו עקום שעולה לאט.', true),
  o('wk-03', 'consistency', ['week'], 'תסתכל על החודש, לא על היום.', true),
  o('wk-04', 'consistency', ['week'], 'כל אימון שסימנת הוא נתון. ביחד הם סיפור.', true),
  r('wk-05', 'consistency', ['week'], 'הרגל של אימונים לוקח חודשים להיבנות, יותר מהרגלי אכילה. כל שבוע פה הוא חלק מזה.', 'lally2010', true),
  o('wk-06', 'consistency', ['week'], 'הקו לא עולה כל שבוע. הוא עולה לאורך זמן.', true),
  o('wk-07', 'strength', ['week'], 'שני קילו וחצי פה, שני קילו וחצי שם. ככה מגיעים רחוק.', true),
  o('wk-08', 'consistency', ['week'], 'מה שנמדד משתפר. מה שלא נמדד נשכח.', true),
  o('wk-09', 'consistency', ['week'], 'העקביות שלך היא הנתון הכי חשוב בעמוד הזה.', true),
  o('wk-10', 'consistency', ['week'], 'שבוע חלש לא מבטל חודש חזק.', true),
  r('wk-11', 'consistency', ['week'], 'התקדמות קטנה היא עדיין התקדמות. והיא מה שמחזיק אותך.', 'amabile2011', true),
  o('wk-12', 'transformation', ['week'], 'כאן רואים מה שהמראה עוד לא מראה.', true),
  o('wk-13', 'consistency', ['week'], 'המשקלות עלו כי אתה הגעת. זה כל הסוד.', true),
  o('wk-14', 'consistency', ['week'], 'הגוף מגיב לדפוס, לא לאירוע.', true),

  /* ---------- personal record ---------- */
  o('pr-01', 'strength', ['pr'], 'שיא חדש. לפני כמה שבועות זה נראה רחוק.'),
  o('pr-02', 'strength', ['pr'], 'זה המשקל הכי כבד שהרמת בתרגיל הזה. תזכור את התחושה.'),
  o('pr-03', 'consistency', ['pr'], 'השיא הזה לא קרה במקרה. הוא קרה בזכות כל האימונים שלפניו.', true),
  o('pr-04', 'strength', ['pr'], 'הגבול זז. הוא תמיד היה יכול לזוז.'),
  o('pr-05', 'strength', ['pr'], 'ככה נראה כוח שנבנה בסבלנות.', true),
  o('pr-06', 'strength', ['pr'], 'המוט כבד יותר, ואתה עדיין עומד.'),
  o('pr-07', 'transformation', ['pr'], 'השיא של היום הוא החימום של עוד כמה חודשים.'),
  o('pr-08', 'discipline', ['pr'], 'רשמת שיא. עכשיו ממשיכים לעבוד, בלי לחגוג יותר מדי.', true),
  o('pr-09', 'competition', ['pr'], 'ניצחת את מי שהיית. זה הניצחון היחיד שנחשב פה.'),
  o('pr-10', 'transformation', ['pr'], 'מי שהיית לפני חודש לא היה מרים את זה.'),
  r('pr-11', 'confidence', ['pr'], 'שמור את הרגע הזה. בפעם הבאה שתפקפק, תזכור שהרמת את זה.', 'bandura', true),

  /* ---------- competition: against yourself ---------- */
  o('cp-01', 'competition', ['open', 'start'], 'לא מתחרים בבחור שבפינה. מתחרים במספר שכתוב בתוכנית.'),
  o('cp-02', 'competition', ['open', 'week'], 'השוואה לאחרים גונבת אנרגיה. השוואה לעצמך בונה אותה.', true),
  o('cp-03', 'competition', ['set'], 'הסט הזה הוא מקצה. תנצח אותו.'),
  o('cp-04', 'competition', ['set'], 'אתה מול המוט. המוט מפסיד.'),
  o('cp-05', 'competition', ['week'], 'טוב יותר מאתמול. לא מאף אחד אחר.', true),
  o('cp-06', 'competition', ['open'], 'תחרות טובה היא כזאת שרק אתה יודע את התוצאה שלה.', true),
  o('cp-07', 'competition', ['pr'], 'היום ניצחת מישהו שהכרת טוב: את עצמך מלפני חודש.'),

  /* ---------- recovery and injury: calm only ---------- */
  o('rc-01', 'recovery', ['open', 'rest', 'missed'], 'מנוחה היא לא פרס. היא חלק מהתוכנית.', true),
  o('rc-02', 'recovery', ['open', 'rest'], 'השרירים גדלים בזמן המנוחה, לא בזמן האימון.', true),
  r('rc-03', 'recovery', ['open', 'workout'], 'שינה היא שיפור הביצועים הכי זול שיש.', 'mah2011', true),
  o('rc-04', 'recovery', ['set', 'start'], 'כאב חד הוא לא אתגר. הוא סימן לעצור ולבדוק.', true),
  o('rc-05', 'recovery', ['open', 'missed'], 'יום מנוחה הוא לא יום מבוזבז.', true),
  o('rc-06', 'recovery', ['open', 'start'], 'להקשיב לגוף זה לא חולשה. זה ניסיון.', true),
  o('rc-07', 'recovery', ['open', 'week'], 'להחלים לאט זה עדיין להתקדם.', true),
  o('rc-08', 'recovery', ['start', 'set'], 'אימון קל היום שומר על אימון חזק בשבוע הבא.', true),
  o('rc-09', 'recovery', ['open', 'rest'], 'סבלנות היא חלק מהכוח.', true),
  o('rc-10', 'recovery', ['open', 'workout'], 'מי שמתאושש נכון חוזר חזק יותר.', true),
  o('rc-11', 'recovery', ['open', 'missed'], 'פציעה היא פרק, לא הסוף.', true),
  o('rc-12', 'recovery', ['start', 'set'], 'היום המטרה היא לזוז נכון, לא לזוז הרבה.', true),
  o('rc-13', 'recovery', ['start', 'set', 'rest'], 'תעבוד עם מה שהגוף נותן היום, בלי להתווכח איתו.', true),
  o('rc-14', 'recovery', ['set'], 'משקל קל, תנועה מלאה. זה האימון של היום.', true),
  o('rc-15', 'recovery', ['exercise', 'workout'], 'עשית מה שנכון לגוף היום. זה כל מה שצריך.', true),

  /* ---------- verified quotations ---------- */
  {
    id: 'q-epictetus-figs', kind: 'quote', cat: 'consistency', ctx: ['open', 'week'], calm: true,
    he: 'שום דבר גדול לא נוצר בבת אחת. גם לא אשכול ענבים, וגם לא תאנה.',
    author: 'אפיקטטוס', ref: 'שיחות, ספר א׳, פרק 15',
    url: 'https://en.wikiquote.org/wiki/Epictetus',
    note: 'Public domain (c. 108 CE). Wikiquote places it at Discourses I.15 §7 ("No thing great is created suddenly, any more than a bunch of grapes or a fig"). Hebrew is our translation.',
  },
  {
    id: 'q-marcus-dawn', kind: 'quote', cat: 'discipline', ctx: ['open', 'start'],
    he: 'בבוקר, כשקשה לקום, תזכור: אתה קם לעשות את העבודה של אדם.',
    author: 'מרקוס אורליוס', ref: 'הגיגים, ספר ה׳, 1',
    url: 'https://standardebooks.org/ebooks/marcus-aurelius/meditations/george-long/text/book-5',
    note: 'Public domain. Meaning confirmed against the George Long translation (1862) via search; Hebrew is our translation.',
  },
  {
    id: 'q-marcus-promontory', kind: 'quote', cat: 'toughness', ctx: ['open', 'rest'], calm: true,
    he: 'תהיה כמו צוק שהגלים נשברים עליו בלי הפסקה. הוא עומד, והמים סביבו נרגעים.',
    author: 'מרקוס אורליוס', ref: 'הגיגים, ספר ד׳, 49',
    url: 'https://lexundria.com/m_aur_med/4.49/lg',
    note: 'Public domain. Passage confirmed in the Long translation (Lexundria); Hebrew is our translation.',
  },
  {
    id: 'q-marcus-obstacle', kind: 'quote', cat: 'restart', ctx: ['open', 'missed'], calm: true,
    he: 'מה שעומד בדרך למעשה מקדם את המעשה. מה שחוסם את הדרך הופך לדרך.',
    author: 'מרקוס אורליוס', ref: 'הגיגים, ספר ה׳, 20',
    url: 'https://lexundria.com/m_aur_med/5.20/lg',
    note: 'Public domain. Our Hebrew translation of 5.20; the exact Long wording was not fetched.',
  },
  {
    id: 'q-seneca-imagination', kind: 'quote', cat: 'toughness', ctx: ['rest', 'start'], calm: true,
    he: 'יש יותר דברים שמפחידים אותנו מדברים שמוחצים אותנו. אנחנו סובלים יותר בדמיון מאשר במציאות.',
    en: 'There are more things, Lucilius, likely to frighten us than there are to crush us; we suffer more often in imagination than in reality.',
    author: 'סנקה', ref: 'מכתבים ללוקיליוס, מכתב 13 (תרגום Gummere)',
    url: 'https://standardebooks.org/ebooks/seneca/moral-letters-to-lucilius/richard-m-gummere/text/letter-13',
    note: 'Public domain. Wording confirmed verbatim in the Gummere translation.',
  },
  {
    id: 'q-seneca-fire', kind: 'quote', cat: 'strength', ctx: ['open', 'pr'],
    he: 'האש בוחנת זהב. הקושי בוחן אנשים חזקים.',
    en: 'Ignis aurum probat, miseria fortes viros.',
    author: 'סנקה', ref: 'על ההשגחה (De Providentia)',
    url: 'https://en.wikipedia.org/wiki/De_Providentia',
    note: 'Public domain. Latin line confirmed; Hebrew is our translation.',
  },
  {
    id: 'q-durant-habit', kind: 'quote', cat: 'consistency', ctx: ['open', 'week'], calm: true,
    he: 'אנחנו מה שאנחנו עושים שוב ושוב. מצוינות, אם כך, היא לא מעשה, אלא הרגל.',
    en: 'We are what we repeatedly do. Excellence, then, is not an act, but a habit.',
    author: 'וויל דוראנט', ref: 'The Story of Philosophy, 1926',
    url: 'https://checkyourfact.com/2019/06/26/fact-check-aristotle-excellence-habit-repeatedly-do/',
    note: 'Usually misattributed to Aristotle. It is Durant summarising Aristotle (1926). US public domain since 2022.',
  },
  {
    id: 'q-patton-fatigue', kind: 'quote', cat: 'toughness', ctx: ['open'],
    he: 'עייפות הופכת את כולנו לפחדנים.',
    en: 'Fatigue makes cowards of us all.',
    author: "ג׳ורג׳ פטון", ref: 'Letter of Instruction No. 1, 6.3.1944',
    url: 'https://barrypopik.com/blog/fatigue_makes_cowards_of_us_all',
    note: 'Often credited to Vince Lombardi, who used it later. Earliest source: Patton, 1944, a US Army document (public domain).',
  },
  {
    id: 'q-ali-suffer', kind: 'quote', cat: 'toughness', ctx: ['set', 'workout'],
    he: 'תסבול עכשיו, ותחיה את שארית חייך כאלוף.',
    en: 'Suffer now, and live the rest of your life as a champion.',
    author: 'מוחמד עלי', ref: 'ראיון, ספטמבר 1978',
    url: 'https://barrypopik.com/blog/suffer_now_and_live_the_rest_of_your_life_as_a_champion',
    rights: 'Short quotation. Fine for personal use; clear with the estate before a commercial release.',
    note: 'The popular "Don\'t quit!" opening is a later addition; we use the 1978 wording.',
  },
  {
    id: 'q-jordan-failed', kind: 'quote', cat: 'restart', ctx: ['missed', 'open'], calm: true,
    he: 'החטאתי יותר מ־9,000 זריקות בקריירה. הפסדתי כמעט 300 משחקים. נכשלתי שוב ושוב ושוב. ובגלל זה אני מצליח.',
    en: "I've missed more than 9000 shots in my career. I've lost almost 300 games. I've failed over and over and over again in my life. And that is why I succeed.",
    author: "מייקל ג׳ורדן", ref: 'פרסומת Nike, 1997',
    url: 'https://www.warc.com/content/article/gale-emmc/nike-inc-9000-shots-campaign/en-gb/85035',
    rights: 'Nike advertising copy (written by Wieden+Kennedy), spoken by Jordan. Personal use only without permission.',
    note: 'The line about game-winning shots is left out: the copywriter said that number was not a recorded statistic.',
  },
  {
    id: 'q-kipchoge-free', kind: 'quote', cat: 'discipline', ctx: ['open'],
    he: 'רק מי שממושמע חופשי באמת.',
    en: 'Only the disciplined ones are free in life.',
    author: "אליוד קיפצ׳וגה", ref: 'Oxford Union, 5.1.2018',
    url: 'https://en.wikiquote.org/wiki/Eliud_Kipchoge',
    rights: 'Short quotation. Personal use; clear before commercial release.',
    note: 'Wording varies between interviews ("The disciplined ones in life are free").',
  },
  {
    id: 'q-king-pressure', kind: 'quote', cat: 'competition', ctx: ['set', 'pr'],
    he: 'לחץ הוא זכות.',
    en: 'Pressure is a privilege.',
    author: "בילי ג׳ין קינג", ref: 'פד קאפ, לאס וגאס, 2000',
    url: 'https://tennis.com/baseline/articles/billie-jean-king-shares-origins-of-favorite-famous-quote-pressure-is-a-privilege',
    rights: 'Short quotation and a book title. Personal use; clear before commercial release.',
  },
  {
    id: 'q-roosevelt-arena', kind: 'quote', cat: 'restart', ctx: ['missed', 'open'], calm: true,
    he: 'הכבוד שייך למי שנמצא בזירה: מי שמתאמץ באומץ, טועה, ונופל שוב ושוב.',
    author: 'תאודור רוזוולט', ref: 'נאום "אזרחות ברפובליקה", סורבון, 23.4.1910',
    url: 'https://www.theodorerooseveltcenter.org/encyclopedia/culture-and-society/man-in-the-arena/',
    note: 'Public domain. Our condensed Hebrew rendering of the "man in the arena" passage; the full English text was not fetched.',
  },
]
