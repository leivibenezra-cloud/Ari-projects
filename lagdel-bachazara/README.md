# מבצע: לגדל בחזרה את הזין

Source of https://lagdel-bachazara.vercel.app (Vercel project `lagdel-bachazara`).
Static site, no build step: `index.html`, `css/site.css`, `js/*.js` (ES modules), `img/`, `fonts/`.

- `original/index.html` - the site as it was before the 2026-11-29 redesign. Reference only.
- `js/original-content.js` - the 30 tasks, week names and 12 prompts, extracted verbatim from the original. Source of truth; don't hand-edit.
- `js/data.js` - everything else the page says (week intros, photo captions, extra prompts, habits, hard-day guides).
- `js/store.js` - localStorage only. Keeps the original keys (`mission30_tasks_v3`, `mission30_journal_v1`, `mission30_review`) so old progress carries over; migrates `mission30_habits` into `mission30_habits_v2` (per date).
- `js/app.js` - rendering and interactions.

Nothing is sent anywhere. No analytics, no backend, no API keys.

Photos: Unsplash (Unsplash License), saved locally as WebP 800/1600w. Fonts: Heebo, Cormorant Garamond (OFL, licences in `fonts/`).

Local preview: `python3 -m http.server` in this folder.
