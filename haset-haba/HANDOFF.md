# הסט הבא – gym app for Leivi's friend (Android APK)

Built 2026-11-30. Vite + React 19 + TS, wrapped with Capacitor 7 (android/).
Owner rules: Hebrew replies, phone only, no terminal steps for him.

## What it does
- Imports the coach's weekly Excel (`src/parse.ts`): rows starting with "יום ..." start a day,
  the single-cell row after it is the focus, a row containing "תרגיל" is the header
  (finds משקל/סטים/חזרות/הערות columns by name), the rest are exercises. Weight is a number (kg)
  or an effort text ("בינוני עד כשל"). Seed program = week 7 from the photo (`src/seed.ts`).
- Workout tab: today's day preselected, tap "סיימתי סט" per set with weight/reps steppers,
  rest timer (+ local notification when the screen is locked, sound, haptics), last session shown.
- השבוע tab: whole week, tap a row to edit, older weeks, rest time + sound settings.
- תזונה tab: photos of the nutrition sheet (IndexedDB), newest first, zoom viewer. Not parsed.
- התקדמות tab: top weight per exercise per session, sparkline.
- Colour edge per muscle group mirrors the coach's coloured cells (`groupOf` in model.ts).

## Design (third pass, 2026-11-30, owner-approved brief: "hybrid identity", sportswear campaign)
Replaces the Apple look; keeps the Apple *feel* (drag-to-close sheets, press feedback, haptics).
Dark only by choice. Karantina (Hebrew display, huge) + Heebo. Black #0b0b0a, warm white #f3efe6,
one accent cobalt #2b4bff used only for "now"/"do" (current set, main button, rest drain).
Photos: 13 Pexels photos (Unsplash blocks automated download), graded by photos/grade.py
(B&W for sport, muted colour for food), bundled as webp in src/assets/photos, mapped in src/photos.ts.
Replace with real photos: same file name into photos/originals, run the script. Credits: photos/CREDITS.md.
Opening screen: first open of each day, auto-closes after 2.4 s or on tap.
Workout: photo header + giant day name; current exercise is the loud panel (giant weight, set squares,
big steppers, cobalt button); others are a quiet ruled list. Rest = inverted warm-white band, huge countdown.
Checked: 360/390/768 no horizontal scroll; main button above the tab bar at 360x800 and 390x800.
Progress and "last time" match exercises by name + rep target.

## Preview for iPhone
`npx vite build --mode preview` -> dist-preview/index.html (one file, invented sample history,
banner says so), converted to preview/haset-haba.html and published:
https://claude.ai/artifact/NMzR2Zfchg1Ejq47KfzSEW

## Build
`npm run build && npx cap sync android && cd android && ./gradlew assembleDebug`
Needs ANDROID_HOME=/home/user/.android-sdk (installed by sdkmanager) and hosts dl.google.com,
maven.google.com, services.gradle.org allowed. Maven Central 404s through the proxy, so
android/build.gradle points every project at Google's Maven Central mirror.
Output: android/app/build/outputs/apk/debug/app-debug.apk (debug-signed).

## Open ideas
- Read the nutrition photo automatically (needs an AI API key).
- "Open with" from WhatsApp straight into the app (send-intent plugin).
- Release signing for updates without reinstall issues (debug key changes per machine).

## Motivation library (2026-11-30)
- Research summary with sources: motivation/RESEARCH.md. Content: src/motivation/library.ts (219 messages:
  178 original, 28 research-based with a source key, 13 verified quotes with ref/url/rights notes).
  Sources: src/motivation/sources.ts. Engine: src/motivation/engine.ts. UI pieces: src/motivation/ui.tsx.
- Moments: open (daily, fixed per day), start (hero, before first set), set (current-exercise panel),
  rest / exercise (rest band), workout (summary), missed (note above the list, dismissable),
  week (progress), pr (full-screen, max once a day; later records go to the rest band).
- No repeats: last 60 ids skipped. Favorites by id (progress screen). Recovery mode in settings: calm only.
- `npm run check:motivation` validates the library and the no-repeat rule.
- Quote sites (wikisource, standardebooks, lexundria) are blocked here; quotes whose exact English
  wording was not read say so in `note`.
