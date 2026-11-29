// Library entry points. Each topic pulls live data: a MedlinePlus summary (term) and
// the top reviews from Europe PMC/PubMed (query). The Hebrew text here is only labels
// and starter questions; no scientific claims are written by hand.

export const SHELVES = [
  {
    id: "psych", name: "פסיכולוגיה ונפש",
    topics: [
      { he: "חרדה", term: "anxiety", query: "anxiety disorders mechanisms treatment", qs: ["מה קורה בגוף ובמוח בזמן התקף חרדה?", "למה חרדה מרגישה כמו סכנה אמיתית גם כשאין סכנה?", "מה עובד הכי טוב לחרדה לפי המחקר?"] },
      { he: "דיכאון", term: "depression", query: "major depression neurobiology psychotherapy", qs: ["מה ההבדל בין עצב לדיכאון?", "איך פעילות גופנית משפיעה על דיכאון?"] },
      { he: "סטרס", term: "stress", query: "chronic psychological stress health effects", qs: ["למה לחץ נפשי יכול לגרום לכאב פיזי?", "מה ההבדל בין סטרס קצר לסטרס כרוני?"] },
      { he: "טראומה", term: "post-traumatic stress disorder", query: "trauma PTSD memory treatment", qs: ["למה זיכרון טראומטי חוזר שוב ושוב?", "מה זה EMDR ומה המחקר אומר עליו?"] },
      { he: "היקשרות ומערכות יחסים", term: "", query: "adult attachment style romantic relationships", qs: ["מה זה סגנון היקשרות חרד?", "למה קשה לעזוב קשר שפוגע בי?", "איך נראית מערכת יחסים בריאה לפי המחקר?"] },
      { he: "ערך עצמי וביטחון", term: "", query: "self-esteem development self-compassion", qs: ["מה המחקר אומר על חמלה עצמית מול ביטחון עצמי?", "איך נבנה ערך עצמי בילדות?"] },
      { he: "הטיות חשיבה ומנגנוני הגנה", term: "", query: "cognitive biases defense mechanisms", qs: ["מה זה עיוות קוגניטיבי ואיך מזהים אותו?", "מה ההבדל בין מנגנון הגנה להטיה קוגניטיבית?"] },
      { he: "הרגלים ומוטיבציה", term: "", query: "habit formation motivation behavior change", qs: ["כמה זמן באמת לוקח לבנות הרגל?", "למה קשה כל כך להתחיל משהו שאני רוצה לעשות?"] },
      { he: "טיפול קוגניטיבי־התנהגותי ו־DBT", term: "", query: "cognitive behavioral therapy dialectical behavior therapy efficacy", qs: ["איך עובד טיפול CBT?", "למי מתאים DBT?"] },
      { he: "התפתחות בילדות ומשפחה", term: "", query: "adverse childhood experiences adult health family dynamics", qs: ["איך חוויות ילדות משפיעות על הבריאות במבוגר?", "מה זה הורות מספיק טובה?"] },
    ],
  },
  {
    id: "body", name: "גוף האדם",
    topics: [
      { he: "שינה ושעון ביולוגי", term: "sleep disorders", query: "sleep circadian rhythm health", qs: ["מה קורה לגוף כשלא ישנים מספיק?", "למה קשה להירדם כשאני לחוץ?"] },
      { he: "הורמונים", term: "hormones", query: "endocrine system stress hormones cortisol", qs: ["מה קורטיזול עושה בגוף?", "איך הורמונים משפיעים על מצב הרוח?"] },
      { he: "לב וכלי דם", term: "heart diseases", query: "psychological stress cardiovascular health", qs: ["איך סטרס משפיע על הלב?", "מה קורה ללב בזמן פעילות גופנית?"] },
      { he: "מערכת העיכול", term: "digestive diseases", query: "gut brain axis microbiome mood", qs: ["מה הקשר בין הבטן למצב הרוח?", "למה לחץ עושה כאבי בטן?"] },
      { he: "מערכת החיסון", term: "immune system", query: "psychoneuroimmunology stress inflammation", qs: ["האם לחץ נפשי מחליש את מערכת החיסון?", "מה זה דלקת כרונית?"] },
      { he: "גנטיקה ואפיגנטיקה", term: "genes and gene therapy", query: "epigenetics environment early life stress", qs: ["מה זה אפיגנטיקה בשפה פשוטה?", "האם טראומה עוברת בגנים?"] },
      { he: "תזונה ומטבוליזם", term: "nutrition", query: "diet mental health metabolism", qs: ["האם מה שאני אוכל משפיע על מצב הרוח?", "מה קורה בגוף בצום?"] },
      { he: "בריאות מינית ופוריות", term: "sexual health", query: "sexual function psychological factors", qs: ["איך לחץ נפשי משפיע על התפקוד המיני?", "מה המחקר אומר על טסטוסטרון ומצב רוח?"] },
      { he: "כאב", term: "chronic pain", query: "chronic pain central sensitization", qs: ["למה כאב יכול להימשך גם אחרי שהפציעה החלימה?", "איך המוח מעבד כאב?"] },
      { he: "פעילות גופנית", term: "exercise and physical fitness", query: "exercise effects brain mental health", qs: ["למה פעילות גופנית משפרת מצב רוח?", "כמה פעילות צריך כדי להרגיש הבדל?"] },
    ],
  },
  {
    id: "brain", name: "מדעי המוח",
    topics: [
      { he: "דופמין ותגמול", term: "", query: "dopamine reward motivation", qs: ["מה דופמין באמת עושה?", "למה הטלפון כל כך ממכר?"] },
      { he: "סרוטונין", term: "", query: "serotonin mood regulation", qs: ["האם דיכאון הוא באמת חוסר בסרוטונין?", "מה עוד סרוטונין עושה בגוף?"] },
      { he: "אוקסיטוצין וקשר", term: "", query: "oxytocin social bonding", qs: ["האם אוקסיטוצין הוא באמת הורמון האהבה?", "מה קורה במוח בפרידה?"] },
      { he: "קורטיזול ותגובת דחק", term: "", query: "HPA axis cortisol stress response", qs: ["מה זה ציר HPA?", "מה ההבדל בין אדרנלין לקורטיזול?"] },
      { he: "זיכרון ולמידה", term: "memory", query: "memory consolidation learning sleep", qs: ["איך נוצר זיכרון?", "למה אני זוכר דברים רעים יותר מטובים?"] },
      { he: "נוירופלסטיות", term: "", query: "neuroplasticity adult brain", qs: ["האם המוח באמת יכול להשתנות במבוגרים?", "מה מגביר נוירופלסטיות?"] },
      { he: "התמכרות", term: "substance use disorders", query: "addiction neurobiology reward circuitry", qs: ["מה קורה במוח בהתמכרות?", "למה קשה כל כך להפסיק?"] },
      { he: "מערכת העצבים האוטונומית", term: "", query: "autonomic nervous system vagus nerve emotion", qs: ["מה זה עצב הוואגוס ומה הוא עושה?", "מה ההבדל בין מצב 'הילחם או ברח' למנוחה?"] },
      { he: "תודעה וקשב", term: "", query: "consciousness attention neuroscience", qs: ["מה המדע יודע היום על תודעה?", "איך עובד קשב?"] },
      { he: "רגשות במוח", term: "", query: "emotion regulation amygdala prefrontal cortex", qs: ["מה תפקיד האמיגדלה?", "איך המוח מווסת רגשות?"] },
    ],
  },
];

export const STARTERS = [
  "למה לחץ נפשי יכול לגרום לכאב פיזי?",
  "מה קורה במוח כשמתגעגעים למישהו שפגע בנו?",
  "איך שינה משפיעה על מצב הרוח?",
  "מה המחקר אומר על חמלה עצמית?",
];
