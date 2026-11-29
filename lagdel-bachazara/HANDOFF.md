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
- **ממתין:** ה־AI לא מחובר. ליווי אמור ליצור מפתח OpenRouter ולהוסיף ב־Vercel משתנה `OPENROUTER_API_KEY`, ואז לכתוב "הוספתי".
  - אחרי זה: לפרוס מחדש (משתני סביבה נקלטים רק בפריסה חדשה), לבדוק `/api/status`, לשאול שאלות אמיתיות בעברית ולבדוק תשובות, מקורות וזמנים.
  - אם OpenRouter מחזיר שגיאה על מודלים חינמיים: צריך להפעיל ב־OpenRouter Settings → Privacy את האפשרות למודלים חינמיים (ולהסביר לו שהספקים עלולים לשמור שאלות).
  - אחרי שעובד: להוסיף `ACCESS_CODE` ב־Vercel ולהזין אותו בהגדרות העוזר.
- בגלל שה־AI לא נבדק עם מודל אמיתי, איכות התשובות "לא נבדקה". הצינור נבדק עם שרת דמה מקומי.

## ספקי AI (server/providers.js)
- Groq (`GROQ_API_KEY`): הכי טוב בפרטיות, אבל לליווי הייתה בעיה בכניסה לאתר שלהם.
- OpenRouter (`OPENROUTER_API_KEY`, אופציונלי `OPENROUTER_MODEL` עם פסיקים לגיבוי). ברירת מחדל: nemotron-3-ultra:free, gemma-4-31b-it:free, openrouter/free. 50 בקשות ביום = כ־25 שאלות.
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
