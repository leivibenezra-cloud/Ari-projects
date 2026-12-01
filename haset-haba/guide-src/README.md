# Exercise guides: how the 3D files are made

The app shows `src/guide/assets/<exercise>.glb`. This folder holds the scripts that produce those files.
They are run by hand (by Claude), not by `npm run build`.

## Assets and licences

| Asset | Source | Licence | In the app |
|---|---|---|---|
| Human body, shape targets, skeleton (`game_engine` rig) and its skin weights | MakeHuman / MPFB2 data files, `makehumancommunity/mpfb2` (`src/mpfb/data`), commit d9648f3 | CC0 1.0 (the project's `LICENSE.ASSETS.md`; its `LICENSE.md` §D says output is the user's own) | yes |
| MPFB2 program code (GPL-3.0) | not used: `human.py` reads the data files itself | n/a | no |
| Posing, motion, bar, plates, bench, clothes colours | written here (`build_bench_press.py`) | ours | yes |
| three.js 0.187 (engine) | npm | MIT | yes |
| gltfpack 0.25 (compression, build step only) | npm | MIT | no |

No motion capture, no Mixamo, no paid or "personal use" assets.

## Rebuild the bench press

```
python -m venv bv && bv/bin/pip install bpy           # Blender 5.3 as a Python module
git clone --depth 1 https://github.com/makehumancommunity/mpfb2.git
bv/bin/python build_bench_press.py mpfb2/src/mpfb/data out.glb report.json
npx gltfpack@0.25.0 -i out.glb -o ../src/guide/assets/bench-press.glb -cc -kn -km
```

The script prints the technique measurements it checks (grip width, upper-arm angle, forearm angle,
touch point, bar travel). They are copied into `src/guide/catalog.ts` (`model.checked`). Stills for phones
without 3D (`bench-press-1..3.webp`) are screenshots of the viewer at 0 s, 2.75 s and 3.45 s.

Tunable from the environment: `GRIP_HALF` (m), `ELBOW_ABD` (deg), `TOUCH_DY` (m), `ARM_FIX`, `RETRACT`.

## How the motion is made
- Body: young adult male, 1.78 m, muscle 0.75. MakeHuman's upper arm is short (0.26 m shoulder-to-elbow);
  its own "upper arm length" target at 0.5 brings it to 0.29 m, in line with anthropometric tables.
- Lying: five points of contact (head, upper back, buttocks on the pad; feet flat), shoulder blades
  pulled back, knees about 90 deg.
- Bar path is a function of time (hold, 2 s down, pause on the chest, 1 s up drifting back over the
  shoulders, hold). Each frame the arms are solved analytically: the elbow is chosen on the circle of
  possible elbows to keep the forearm near vertical and the upper arm near `ELBOW_ABD` from the torso.
- Fingers and thumb are bent joint by joint onto a ring around the bar (closed grip).
- Body colours are vertex colours: R = working muscles (1 main, 0.55 helping), G/B = clothes.

## Checking
`node scripts/check-guide.cjs` (after `npm run build`): sizes, throttled load time, controls, touch
rotation, memory over 15 open/close cycles, offline, failed download, no-WebGL fallback.
