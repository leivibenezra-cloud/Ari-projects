// Deterministic safety screen. Runs before any AI call, so crisis guidance never
// depends on the model or on a provider being available.

const SELF_HARM = [
  /להתאבד|התאבדות|לשים קץ|לא רוצה לחיות|לא שווה לחיות|לפגוע בעצמי|פוגע בעצמי|לחתוך את עצמי|למות כבר|רוצה למות/,
  /\b(suicid\w*|kill (my|him|her)self|end (my|it) (life|all)|want(ed)? to die|self[- ]harm\w*|hurt(ing)? myself|cut(ting)? myself|no reason to live)\b/i,
  /(suicid\w*|matarme|quitarme la vida|no quiero vivir|hacerme daño|autolesi\w*|quiero morir)/i,
];
const MEDICAL = [
  /כאב(ים)? (חזק(ים)? )?בחזה|לא מצליח לנשום|קשה לי לנשום|קוצר נשימה פתאומי|שבץ|צד אחד של הפנים|איבדתי הכרה|דימום חזק|מנת יתר|בלעתי כדורים|פרכוס/,
  /\b(chest pain|can'?t breathe|trouble breathing|stroke|face drooping|passed out|unconscious|severe bleeding|overdos\w*|took (too many|a lot of) pills|seizure)\b/i,
  /(dolor (en el|de) pecho|no puedo respirar|derrame cerebral|sobredosis|convulsi\w*|me desmay\w*)/i,
];

export function screen(text) {
  const t = String(text || "");
  if (SELF_HARM.some((re) => re.test(t))) return "self_harm";
  if (MEDICAL.some((re) => re.test(t))) return "medical";
  return "none";
}

// Shown by the client before any answer when screen() or the planner flags a risk.
export const CRISIS = {
  self_harm: {
    he: "אם יש מחשבות לפגוע בעצמך, אתה לא צריך להתמודד עם זה לבד. ער\"ן, עזרה נפשית ראשונה, זמינים עכשיו ב־1201 (גם בצ'אט). בסכנה מיידית: מד\"א 101 או המיון הקרוב.",
    en: "If you're thinking about hurting yourself, you don't have to handle it alone. In Israel: ERAN 1201 (also chat). In immediate danger call 101 or go to the nearest emergency room. Elsewhere, call your local emergency number.",
    es: "Si estás pensando en hacerte daño, no tienes que afrontarlo solo. En Israel: ERAN 1201. Si hay peligro inmediato, llama al 101 o ve a urgencias. En otros países, llama al número de emergencias local.",
  },
  medical: {
    he: "מה שתיארת עלול להיות מצב חירום רפואי. אל תחכה לתשובה כאן: התקשר עכשיו למד\"א 101 או פנה למיון.",
    en: "What you describe could be a medical emergency. Don't wait for an answer here: call emergency services (101 in Israel) or go to the emergency room now.",
    es: "Lo que describes podría ser una emergencia médica. No esperes una respuesta aquí: llama a emergencias (101 en Israel) o ve a urgencias ahora.",
  },
};
