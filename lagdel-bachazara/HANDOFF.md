# HANDOFF - lagdel-bachazara (עודכן 2026-11-29)

## מה זה
- אתר: https://lagdel-bachazara.vercel.app ("מבצע: לגדל בחזרה את הזין", תוכנית 30 יום).
- עוזר מחקר "גוף ונפש": https://lagdel-bachazara.vercel.app/mind/
- קוד: ריפו `leivibenezra-cloud/my-proxy` (ציבורי!), תיקייה `lagdel-bachazara/`, ענף `claude/determined-allen-dox5yq`.
- Vercel: team `team_GonykhIsIa9y9x1x6doilUQb`, project `prj_O8OcK0bnIjfnQGZ1xlGzZMAuqfLT`. Root Directory = `lagdel-bachazara` (נשמר בפרויקט, אז גם Redeploy בכפתור עובד).
- פריסה: Vercel MCP `create_deployment` עם `gitSource {type:github, org:leivibenezra-cloud, repo:my-proxy, ref:<branch>, sha:<commit>}`, `target: production`. לבדוק אחר כך שהאתר מחזיר 200.

## הבעלים
- ליווי, עובד רק מהטלפון, עברית, בלי פקודות טרמינל. לשלוח קישורים לחיצים (גם קישורי GitHub עם מילוי מראש).
- כלל קבוע: סקיל `site-anti-template` לכל עבודה על אתר (3 שאלות, טבלת בדיקה, אישור, ורק אז תיקון).
- לא לבקש ממנו להדביק מפתחות בצ'אט. הוא דחה את טופס ה־credential של הסשן; מפתחות הוא מוסיף ישירות ב־Vercel.

## מצב נוכחי
- האתר הראשי: גמור ובאוויר. 30 המשימות זהות למקור (נבדק מילה במילה), יומן, הרגלים, ערכת עזרה, יום 30. 48 בדיקות עוברות.
- עוזר המחקר: באוויר. חיפוש מחקרים, ספרייה, הגדרות, כרטיס חירום: עובדים עם נתונים אמיתיים.
- **ה־AI מחובר ועובד (2026-11-29).** `OPENROUTER_API_KEY` ב־Vercel, נפרס ונבדק עם שאלות אמיתיות בעברית
  (שינה, חרדה לפני פגישות): תשובה מלאה, 4-5 מקורות אמיתיים מצוטטים, 0 ציטוטים מומצאים. זמן כולל כ־35-60 שניות
  (תכנון 8-19 שנ', חיפוש 2-13 שנ', תשובה 20-30 שנ').
  - כל המודלים החינמיים "חושבים" לפני שעונים, והחשיבה נספרת ב־max_tokens. בלי טיפול התשובה נחתכה באמצע.
    תיקון: `reasoning: {effort: low/minimal, exclude: true}` + 6000 טוקנים נוספים, ו־`truncated` בתשובת /api/answer.
  - nemotron-3-ultra-550b איטי מדי לתשובות (נפל ב־50 שנ'). סדר ברירת מחדל עכשיו: gemma-4-31b-it, nemotron-3.5-super-vl,
    ernie-5.5-flash-preview (כולם :free). בפועל super-vl ענה הכי טוב.
  - איכות: טובה, לפעמים מילה באנגלית או שגיאת כתיב בתוך העברית (למשל "under pressure").
  - הגדרת הפרטיות למודלים חינמיים ב־OpenRouter לא הייתה צריכה שינוי.
- **הבא:** `ACCESS_CODE` ב־Vercel (כדי שזרים לא ישרפו את 50 הבקשות ביום) והזנה שלו בהגדרות העוזר. הוצע לליווי.

## ספקי AI (server/providers.js)
- Groq (`GROQ_API_KEY`): הכי טוב בפרטיות, אבל לליווי הייתה בעיה בכניסה לאתר שלהם.
- OpenRouter (`OPENROUTER_API_KEY`, אופציונלי `OPENROUTER_MODEL` עם פסיקים לגיבוי). ברירת מחדל: gemma-4-31b-it:free, nemotron-3.5-super-vl:free, ernie-5.5-flash-preview:free. 50 בקשות ביום = כ־25 שאלות.
- כל שרת תואם OpenAI: `LLM_BASE_URL` + `LLM_MODEL`.
- **GitHub Models נסגר ב־2026-07-30** (עונה "OK" טקסט). הוסר מהקוד. משתנה `GITHUB_MODELS_KEY` שנשאר ב־Vercel לא בשימוש.
- Gemini חינמי נפסל: לפי התנאים בני אדם יכולים לקרוא את השאלות.
- Grok (xAI) בתשלום, לא לבלבל עם Groq.

## לקחים טכניים
- Europe PMC: לא לשלוח `sort=RELEVANCE` (מחזיר 503). משתמשים ב־`TITLE_ABS:(...)` ובשני מעברים: ברירת מחדל + `sort=CITED desc`.
- בסנדבוקס, fetch של Node צריך `NODE_USE_ENV_PROXY=1`.
- הרצה מקומית: `NODE_USE_ENV_PROXY=1 node scripts/dev.mjs 8780` מתוך `lagdel-bachazara/`.
- הדפדפן לא מקבל שם קובץ בעברית בהורדה, לכן הקבצים נקראים journal-*.txt ו־conversations.txt.

## פתוח (לא דחוף)
- הריפו `my-proxy` ציבורי. אפשר להעביר לריפו פרטי אם ליווי יפתח אחד.
- ICD-11 לא מחובר (דורש הרשמה ל־WHO).
- להציע לליווי למחוק את הטוקן `lagdel-mind` ב־GitHub ואת `GITHUB_MODELS_KEY` ב־Vercel.
