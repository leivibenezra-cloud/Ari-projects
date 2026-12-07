# הסט הבא — HANDOFF

Last updated 2026-11-30. Read this first, then `AUDIT.md` (audit + per-stage status) when the task touches
something listed there.

## Who, what, where
- Owner: Leivi. Phone only (iPhone), Hebrew replies, plain language, clickable links, never ask him to run
  commands. Standing rule: for site/design work, audit first, show a table, wait for approval, fix only what
  he approved (skill `site-anti-template`).
- App: "הסט הבא", an Android training app for Leivi's friend Avi (first name only, never the surname: the repo
  is public). Avi gets a weekly Excel plan and a nutrition menu photo from his coach.
- Code: `leivibenezra-cloud/Ari-projects` (was my-proxy), branch `main`, folder `haset-haba/` (merged from `haset-haba-app` 2026-12-06).
- Stack: Vite + React 19 + TypeScript, wrapped with Capacitor 7 (`android/`). No backend. Data stays on the phone.
- iPhone: use the website (below). Old artifact preview: https://claude.ai/artifact/NMzR2Zfchg1Ejq47KfzSEW
  If the link doesn't open for him, send the single-file preview (`npx vite build --mode preview` →
  `dist-preview/index.html`) with SendUserFile, display "render". Downloads/share don't work in the preview.

## Website / iPhone app (added 2026-11-30)
- Live: https://haset-haba.vercel.app (Vercel project `haset-haba`, team leivibenezra-cloud, root dir `haset-haba/`,
  `vercel.json` here). On iPhone: Safari → Share → "Add to Home Screen" → opens full screen with its own icon.
- PWA bits: `public/manifest.webmanifest`, icons (`public/*.png`, same plate as the Android icon),
  `public/sw.js` (offline: pages network-first, hashed assets cache-first; bump `CACHE` if the strategy changes),
  iOS meta tags in `index.html`, `navigator.storage.persist()`. SW registered only on the web production build
  (not native, not the preview file).
- Web share: `deliver()` uses `navigator.share({files})` when possible (iPhone: save to Files / WhatsApp),
  else a download. Coach summary uses `navigator.share` on the web. Inputs are ≥16px (no iOS zoom).
- Data lives in the browser of that phone (localStorage + IndexedDB). Home-screen apps are not auto-cleared by
  iOS; still recommend backups. Reminders/notifications are native-only (web shows "not available").
- Deploys: Vercel builds pushes to `haset-haba-app` and `main` only (ignore-build command on the project).
  Vercel's production branch is `main`, so pushes to `haset-haba-app` make previews; to update the live site
  from this branch, create a production deployment via the Vercel MCP (`create_deployment`, gitSource ref
  haset-haba-app, target production), or merge to main.

## Build and release
- Web: `npm run build`. Preview with invented history (banner says so): `npx vite build --mode preview`.
  The production build never contains demo data (`VITE_DEMO` only in preview mode).
- Checks: `npm run check:motivation` (library size, ids, sources, safety rule, no repeats).
- APK: GitHub workflow `.github/workflows/haset-haba-apk.yml` (repo root) builds a signed release on every push
  touching `haset-haba/` (branches haset-haba-app, main) and publishes a GitHub Release:
  https://github.com/leivibenezra-cloud/Ari-projects/releases/latest
- Signing: permanent key, encrypted at `android/release.keystore.enc` (AES-256, pbkdf2 200k).
  Repository secret `HASET_HABA_SIGNING_KEY` decrypts it and is also the keystore/key password, alias `haset-haba`.
  **Status: Leivi has the password (sent as a file); he had not yet added the secret, so the workflow fails at
  its first step until he does.** Claude cannot set Actions secrets or read Actions runs through this
  environment's GitHub proxy; check runs via `gh api repos/.../commits/<sha>/check-runs`.
  Never commit `android/release.keystore` (gitignored). Without the password no update installs over the app.
- Local Android build needs: Android SDK at ANDROID_HOME (`sdkmanager "platforms;android-35" "build-tools;35.0.0"`),
  hosts dl.google.com, maven.google.com, services.gradle.org allowed. Maven Central 404s through the proxy, so
  `android/build.gradle` points every project at Google's Maven Central mirror. versionCode = env VERSION_CODE.
- Last APK handed to Leivi: release, versionCode 1, permanent key (SHA-256 09e3e47a…944d). The very first APK
  (earlier the same day) was debug-signed: if Avi installed it, he must uninstall once.

## Code map (src/)
- `store.ts` — single state in localStorage `haset-haba:v1`, schema 2, `migrate()` (additive only, keeps a copy
  of old data), unreadable data parked under its own key, failed saves shown by a banner. Sessions keep `names`
  snapshots (history survives renames/removals) and `notes`. Plan editing helpers, meals, goals, rest timer.
- `model.ts` types · `parse.ts` Excel import + checks · `seed.ts` week 7 sample (no surname) · `compare.ts` program diff
- `Workout.tsx` current exercise panel, quick strip, set editor, notes, mood picker, records, summary
- `Plan.tsx` week strip, edit mode, coach day notes, compare sheet, import
- `Food.tsx` + `Meals.tsx` menu photos (IndexedDB via `images.ts`) and daily meals (text only, no nutrition math)
- `Progress.tsx` + `stats.ts` numbers / my journey / goals, all computed from logged sets only
- `Settings.tsx` profile, units (`units.ts`, stored kg), rest, sound, vibration, motion, motivation mode,
  notifications (`notify.ts`, local only, all off by default), backup/restore/export (`backup.ts`)
- `coachReport.ts` rule-based summary for the coach (no AI) · `native.ts` haptics, sound, rest notification
- `motivation/` library (318 messages: 268 original, 37 research-based, 13 verified quotes), sources, engine
  (moments, no repeats over last 60, daily line, quiet/recovery modes, moods), ui, share image.
  Research summary: `motivation/RESEARCH.md`.
- Photos: 15 Pexels photos graded by `photos/grade.py` (B&W sport, muted colour food) into
  `src/assets/photos/*.webp`, mapped in `src/photos.ts`. Replace: same file name in `photos/originals/`, run the
  script. Credits: `photos/CREDITS.md`. Unsplash blocks automated downloads; Pexels works.

## Exercise guides in 3D ("איך מבצעים?", added 2026-12-01, PROTOTYPE awaiting Leivi's approval)
- Guides: בנץ פרס, בנץ אחיזה צרה, חזה עליון דאמבלים (family 1), משיכה בפולי עליון, פרפר במכשיר (family 2, 2026-12-01).
  Button "איך מבצעים?" in the open exercise card, shown only when the name is an exact known name of that exercise
  (`src/guide/match.ts`; anything else, e.g. פין בנץ / smith / machine, gets nothing).
- Code: `src/guide/` – `match.ts` (tiny, ships with Workout), `catalog.ts` (content, sources per line, asset licence,
  measured technique), `GuideScreen.tsx` + `guide.css` (React.lazy chunk), `viewer.ts` (plain three.js 0.187,
  dynamic import; disposes everything incl. the GL context), `assets/bench-press.glb` (202 KB, meshopt) + 3 stills
  for phones without WebGL.
- The .glb files are built by `guide-src/` (shared library `gymlib/` + one short spec per exercise; bpy +
  MakeHuman/MPFB2 CC0 data files, our own motion); see `guide-src/README.md`. No mocap, no paid assets. Content sources: NSCA, ACE, Green & Comfort 2007,
  Frontiers 2024, Biology of Sport 2021 (most source sites are blocked from this environment: facts came via search
  excerpts; noted in catalog).
- Checks: `npm run check:guide-names` (64 cases), `npm run build && npm run check:guide` (36 browser checks: sizes,
  throttled load, controls, speed, touch rotation, 15 open/close memory, offline, failed download, no-WebGL, and the
  other guides opened from their exercise in the sample plan).
- Exercises in the sample plan: 14 distinct. Unclear ones to ask the coach: חתירה במכשיר, כתף אחורית, תאומים.
- 2026-12-01 fix: rotating froze on Leivi's phone. Cause: `controls.update()` inside the frame fires 'change', whose
  handler booked a second frame, so frames in flight doubled each drag frame. Fixed in `tick` (book once), plus:
  phones render at 1.5x max, resolution only steps down in the first 6 s and never during a drag.
  `?diag=1` in the address shows live fps / worst frame / GPU on the 3D stage (for checks on a real phone).
- 2026-12-01: Leivi APPROVED the prototype ("works great"). Next: all plan exercises, one family per session:
  1. bench: DONE 2026-12-01 בנץ אחיזה צרה (grip = shoulder width as the plan says, touch at the bottom of the
     breastbone, upper arm ~37 deg), חזה עליון דאמבלים (bench 30 deg, 35 kg dumbbells). Library refactor done
     (bench press rebuilt from it, numbers within 1 mm / 0.1 deg). פין בנץ NOT built: Leivi must confirm what it is
     first (assumed pin press from rack pins at about chest height; "עבודה על כוח מתפרץ" = explosive press).
     Open for the coach: incline angle (built 30 deg; 45 also common). Leivi approved; LIVE on production
     2026-12-01 (create_deployment from haset-haba-app @3b39f3c).
  2. cables/machines: DONE 2026-12-01 משיכה בפולי עליון (wide overhand grip 66 cm = 1.5x shoulder joints, lean 20 deg,
     shoulders down/back first, bar 4 cm in front of the upper chest, 1 s down / 2 s up) and פרפר במכשיר (handle
     machine, handles at nipple line, elbow fixed at 155 deg, lever axis through the shoulder, opens only to 8 deg in
     front of the shoulder line). Library: `machines.py`, `set_hand` (any handle direction), `shrug`, `bend_spine`,
     `rep_progress`, paint for lats/mid back/rear delt/biceps; old guides rebuild identically (report diff = none).
     Assumptions to confirm with the coach: pulldown grip not written on the plan (built wide overhand, the usual
     meaning); pec deck built with handles (elbow-pad machines: same movement, noted in the guide).
     Still waiting on the coach: פשיטת מרפקים פולי עליון (rope/bar), חתירה במכשיר, כתף אחורית.
     Known look issue (all guides, from paint.py): the shirt's neckline and sleeve edges are jagged.
     LIVE on production 2026-12-01 (create_deployment from haset-haba-app @bb5778c), at Leivi's request.
  3. arms: יד קדמי מוט W, כפיפת מרפקים בישיבה עם משקולות יד
  4. legs: דדליפט, לחיצות רגליים, תאומים
  Waiting on the coach (no animation until answered): חתירה במכשיר (seated cable vs chest-supported machine),
  כתף אחורית (reverse pec deck / dumbbells / face pull), תאומים (standing / seated / on leg press),
  פשיטה בפולי (rope / bar), פין בנץ (confirm pin press).
  Token rules agreed: first refactor build_bench_press.py into a shared library (body, equipment, arm/leg IK,
  grip, export) + short per-exercise spec; check technique by printed angles + ONE 8-frame contact sheet per
  exercise; run check:guide once per family; short Hebrew report; new session per family.
  Each new guide: entry in catalog.ts (sources per line), exact aliases in match.ts (+ check-guide-names cases),
  GLB via gltfpack, 3 stills, measured `checked` lines. Deliver a Vercel share link (get_access_to_vercel_url on
  the deployment URL) for Leivi to test.

## Design (approved by Leivi)
Dark only: black #0b0b0a, warm white #f3efe6, one accent cobalt #2b4bff (only for "now"/"do").
Karantina (Hebrew display, huge) + Heebo. Editorial, asymmetric, cinematic B&W photography.
Keeps Apple-style interaction: drag-to-close sheets, press feedback, haptics. One-hand use first: the main
button sticks above the tab bar.

## Gotchas
- Never return a fresh object/array from a `useStore` selector (infinite render loop): select a slice, `useMemo`.
- CSS class names are global; prefix state classes (week strip uses `c-rest`, `c-done`…).
- In RTL wrap numbers/`+30` in `<bdi>`; use logical CSS properties.
- Quotes of living people carry `rights` (personal use only, no share button).
- Messages mentioning pain must be calm and say stop/check (enforced by the check).

## Open / next
1. Leivi adds the `HASET_HABA_SIGNING_KEY` secret → re-run the workflow → release appears.
2. Test on Avi's real phone: notifications, vibration, share to WhatsApp, timer with screen locked, restore file picker.
3. Not built on purpose: cloud sync (chose file backup), light theme (chose dark), AI menu reading and AI coach
   (no API key; settings say "not active").
4. Avi's surname is still in the first commit's history on this branch (history rewrite was blocked); only
   recreate the branch with Leivi's approval.
5. Merge `haset-haba-app` into main when Leivi approves (root CLAUDE.md asks to keep main current).
