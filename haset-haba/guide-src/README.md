# Exercise guides: how the 3D files are made

The app shows `src/guide/assets/<exercise>.glb`. This folder holds the scripts that produce those files.
They are run by hand (by Claude), not by `npm run build`.

## Assets and licences

| Asset | Source | Licence | In the app |
|---|---|---|---|
| Human body, shape targets, skeleton (`game_engine` rig) and its skin weights | MakeHuman / MPFB2 data files, `makehumancommunity/mpfb2` (`src/mpfb/data`), commit d9648f3 | CC0 1.0 (the project's `LICENSE.ASSETS.md`; its `LICENSE.md` §D says output is the user's own) | yes |
| MPFB2 program code (GPL-3.0) | not used: `human.py` reads the data files itself | n/a | no |
| Posing, motion, bar, plates, benches, dumbbells, cable machines (lat pulldown, pec deck), clothes colours | written here (`gymlib/`, exercise files) | ours | yes |
| three.js 0.187 (engine) | npm | MIT | yes |
| gltfpack 0.25 (compression, build step only) | npm | MIT | no |

No motion capture, no Mixamo, no paid or "personal use" assets.

## Layout
- `human.py` – the body from the CC0 data files (mesh, shape targets, `game_engine` skeleton, weights).
- `gymlib/` – shared library: `scene` (scene, materials, export), `paint` (working muscles + clothes as vertex
  colours: chest, upper chest, front/rear shoulder, triceps, biceps, lats, mid back), `equipment` (bar + plates,
  flat bench, incline bench, dumbbells), `machines` (lat pulldown station, pec deck with levers, weight stacks,
  cables; moving parts are separate objects), `rig` (placing the athlete on a bench or seat, leg IK with feet flat,
  closed grip on a handle in any direction (`set_hand`), arm IK with the coach's elbow choice or a pole
  (`pose_arms(elbow=...)`), shoulder girdle up/down/back per frame (`shrug`), chest up (`bend_spine`), fingers
  around a handle, landmarks), `press` (one rep: `rep_path` for presses, `rep_progress` for pulls and flies;
  per-frame solve; report).
- One short file per exercise with its technique targets and numbers:
  `bench_press.py`, `close_grip_bench.py` (both via `flat_barbell.py`), `incline_db_press.py`, `lat_pulldown.py`,
  `pec_deck.py`.
- `<exercise>-report.json` – the measured technique numbers; copied into `src/guide/catalog.ts` (`model.checked`).
- `shoot.cjs` + `sheet/` – pictures through the app's own viewer: an 8-frame contact sheet (side + front, 4 moments)
  to check the motion by eye, and the 3 stills for phones without 3D.

## Rebuild a guide
```
python -m venv bv && bv/bin/pip install bpy           # Blender 5.3 as a Python module
git clone --depth 1 https://github.com/makehumancommunity/mpfb2.git
bv/bin/python close_grip_bench.py mpfb2/src/mpfb/data out.glb close-grip-bench-report.json
npx gltfpack@0.25.0 -i out.glb -o ../src/guide/assets/close-grip-bench.glb -cc -kn -km
node shoot.cjs close-grip-bench-press sheet.png stills   # run from haset-haba/; stills go to src/guide/assets
```
A build takes ~3 s. Tunable from the environment: flat bars `GRIP_HALF` (m), `ELBOW_ABD` (deg), `TOUCH_DY` (m),
`ARM_FIX`, `RETRACT`, `REACH`; incline `ANGLE`, `TOP_X`, `BOT_X`, `CLEAR`, `WRIST_EXT`; pulldown `LEAN`, `GRIP_HALF`,
`CH_Z`, `GAP`, `UP_TOP`, `DOWN_BOT`, `BACK_BOT`, `CHEST_UP`, `HEAD_FWD`, `EL_OUT`, `EL_BACK`; pec deck `BACK_LEAN`,
`DROP`, `ELBOW`, `OPEN`, `CLOSE_X`, `EL_BACK`, `EL_DOWN`. `MUSCLES=1 node shoot.cjs ...` lights the working muscles
on the sheet. Every guide has five phases (hold, move, far end, move back, hold); shoot.cjs reads them by order.

## Adding an exercise (same family or new)
1. A spec file: equipment, where the body is, the path of the handle(s) over time, the numbers to report.
2. Build, pack, `shoot.cjs` sheet: check the printed angles against the sources, look at the sheet once.
3. `catalog.ts` entry (every line with its sources), exact names in `match.ts` + cases in `check-guide-names.ts`,
   stills, `checked` lines from the report. `npm run check:guide-names`, `npm run build && npm run check:guide`.

## How the motion is made
- Body: young adult male, 1.78 m, muscle 0.75. MakeHuman's upper arm is short (0.26 m shoulder-to-elbow);
  its own "upper arm length" target at 0.5 brings it to 0.29 m, in line with anthropometric tables.
- Flat bench: five points of contact (head, upper back, buttocks on the pad; feet flat), shoulder blades
  pulled back, knees about 90 deg. Incline: the whole skeleton tilted to the back pad's angle, then moved until
  the back touches the back pad and the buttocks the seat; legs re-solved to feet flat.
- The handle path is a function of time. Each frame the arms are solved analytically: the elbow is chosen on the
  circle of possible elbows to keep the forearm near vertical and the upper arm near the aimed angle from the torso.
- Dumbbells: at the bottom they stop where their inner heads clear the body by ~1 cm (measured, not guessed).
- Fingers and thumb are bent joint by joint onto a ring around the handle (closed grip).
- Lat pulldown: seated, leaning back 20 deg, bar straight down from the pulley (the cable stays vertical). The
  shoulders go down and back first, then the elbows (pole: out, down, a little back); the chest lifts 6 deg toward
  the bar while the neck keeps the eyes forward. The bar stops 4 cm in front of the upper chest.
- Pec deck: each lever turns about a vertical axis through the shoulder joint, so the elbow angle (155 deg) stays
  the same through the arc; the hands start 8 deg in front of the shoulder line, never behind it.
- Body colours are vertex colours: R = working muscles (1 main, 0.55 helping; the upper chest can differ from
  the rest of the chest), G/B = clothes.

## Checking
`node scripts/check-guide.cjs` (after `npm run build`): sizes of every model, throttled load time, controls, touch
rotation, memory over 15 open/close cycles, offline, failed download, no-WebGL fallback, and each other guide
opened from its exercise in the sample plan.
