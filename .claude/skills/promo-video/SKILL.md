---
name: promo-video
description: Leivi's ready-made recipe for short vertical promo videos (WhatsApp status / Instagram / reels, 9:16) for events, trips, fun days, classes, sales, etc., like the AQUAFUN video. Cartoon (Pixar-style) scenes with real AI motion, beat-synced cuts, bouncy captions, a details card, music and sound effects, all free. Use whenever he asks for a "סרטון", "פרומו", "סטטוס", "סרטון הזמנה", "כמו של aquafun", or sends a flyer/details and wants a video.
---

# Promo video (the AQUAFUN recipe)

Owner: Leivi. Phone only, **reply in Hebrew**, short. Never ask him to run commands.
He wants to say "make a video for X" and get a finished video, **without explaining the style again**.
The style, pacing and pipeline are fixed here; only the event details and scenes change.

Full worked example: `examples/aquafun/brief.json`. Its finished result is `aquafun/output/aquafun_final_sin_voz.mp4` in this repo.

## 1. Intake: one message, no more

- If he sent a **flyer / picture / text**: read every detail from it yourself (name, date, hours, place, price,
  phones, who it is for, notes). Don't ask about what is already in it.
- Ask **only** what is missing and needed, all in **one** message. Typically at most: what the event is, and
  the date/place/contact if they are not given.
- Defaults (don't ask, just use; he can change them later):
  - **Language of the on-screen text = language of the flyer/details.** His mother's events (Argentina) → Spanish
    (rioplatense: "vení", "las esperamos"). Hebrew when he writes the details in Hebrew. 
  - **Women's / religious events → modesty rules on** (section 6). His mother's events are almost always women-only.
  - Length ~25 s: cold-open splash, 5 scenes with 2-line captions, a fast 6-cut montage, details card, finale + confetti.
  - Text style "style 4": white script line with coloured outline + big gradient word with white outline.
  - Palette: `water` for pools/sea/summer, `warm` for parties/simchas/sales, `nature` for trips/parks, `night` for evening events.
  - No narration (he removed the voice on AQUAFUN). Music + ambience + sound effects.
  - Corner tag `B"SD` (Spanish) / `בס"ד` (Hebrew) for his family's events.
- Then send a **short plan in Hebrew** (5 scene ideas, one line each, plus the captions) and start right away
  unless he asks to wait. Generating images costs Figma credits, so if a detail is truly unknown, ask first.

## 2. Setup (you, not him)

```bash
R=$(ls -d /home/user/ari-projects /home/user/Ari-projects /home/user/my-proxy 2>/dev/null | head -1)   # repo folder (renamed 2026-12-07)
SK=$R/.claude/skills/promo-video
bash $SK/scripts/setup.sh                 # pillow, scipy, gradio_client; checks ffmpeg + Hebrew shaping
WD=$R/videos/<short-name>  # one folder per video
mkdir -p $WD/scenes $WD/clips && cp $SK/examples/aquafun/brief.json $WD/brief.json   # then edit it
```
Work-folder layout: `brief.json`, `scenes/s1..sN.png`, `clips/m1..mN.mp4`, optional `audio/`, `tmp/` (scratch, not
committed), `output/<name>.mp4`.

## 3. brief.json (the only thing that changes per video)

| key | meaning |
|---|---|
| `name` | output file name |
| `lang` | `es`, `en`, `he` … (`he` = right-to-left + Hebrew fonts automatically) |
| `corner` | small tag top-right on the card (`B"SD` / `בס"ד`), or omit |
| `modest` | `true` adds the modesty negatives to the motion step |
| `palette` | `water` / `warm` / `nature` / `night`; fine-tune with `colors` {accent, big:[[r,g,b],[r,g,b]], tint, price, veil} |
| `particles` | `bubbles` (default, water) or `none`; per-scene `fx`: `bubbles` / `sparkles` / `hearts` |
| `music` | `{file, bpm, offset}`; default `music_party_125bpm.wav`, 125, 0.656 (cheerful latin-pop). Cuts follow the beat |
| `ambience` | background loops, e.g. `["kids","pool"]` (water park). `[]` for other places |
| `intro` | cold open: `{scene, from, beats, sfx}` — a 2-beat flash of the most exciting scene |
| `scenes[]` | `image_prompt`, `motion_prompt`, `caption: [script line, BIG WORD]`, optional `caption_pos` (`top` when faces are low in the frame), `caption_anim` (`slide`/`drop`/`pop`), `beats` (default 6 = 2.9 s), `focus: [cx, cy_start, cy_end]` (where to zoom, 0–1), `enter` (`whip`/`zoom`/`spin`/`cut`), `flash`, `fx`, `sfx` + `sfx_at` |
| `montage` | `{after_scene, cuts}` — fast 1-beat cuts of all scenes |
| `card` | details screen: `bg_scene`, `beats`, `items[]` of `{t: script/big/text/price/sticker, text, size, color, bg, fg, rot, y}`. Leave out `y` to stack items automatically; text that is too wide shrinks itself. Colours: white, cream, yellow, pink, navy, whatsapp, blue, orange, purple, accent, or [r,g,b] |
| `finale` | `{scene, lines: [script, BIG], beats}` + confetti |
| `segs` | (rare) a hand-made timeline; replaces the automatic one |

Card writing tips: keep it to ~8–14 lines; put **date** in a sticker, **price** as `price`, **WhatsApp** as a green
sticker, small print (ages, donations) as small `text` at the bottom. Copy numbers exactly from the flyer.

## 4. Scenes (pictures) – Figma `generate_image`

- Figma file "Aquafun video" already exists in his account (use it, or `create_new_file`). `create_session` first.
- One call per scene: `width 1152, height 2048` (9:16), prompt starts with
  *"Pixar-style 3D animated still, vertical 9:16."* then the scene, then the modesty sentence (section 6), then
  *"Bright sunny colours, cheerful, no text, no logos."* Keep the same characters/outfit description across scenes
  so the family looks consistent.
- Download: try the returned `image.url` with curl. figma.com asset URLs were blocked by the proxy last time; then
  use `get_screenshot` on the node with `maxDimension: 2048` and `enableBase64Response: true` and decode the base64
  to `scenes/sN.png`.
- **Look at every image** before using it (modesty, extra fingers, men in the background, text gibberish).
  Regenerate a bad one with `nodeId` to replace it in place.
- Good scene recipe: arrival → the main attraction → a warm mother-daughter moment → the big "wow" moment
  (splash / dance / surprise; this one also opens the video) → everyone together waving at the camera.

## 5. Motion, edit, sound

```bash
python3 $SK/scripts/animate.py $WD all        # Wan 2.2 image-to-video, free HF Space, ~1 min per scene
python3 $SK/scripts/make.py $WD --frames 0.5,2.5,5,8,10.2,12.2,15.5,18.5,21.5,23.5   # stills only, ~1 min
python3 $SK/scripts/make.py $WD               # full video, ~6-8 min on 4 CPUs -> $WD/output/<name>.mp4
```
- `animate.py` needs the HF token saved as a network secret for `zerogpu-aoti-wan2-2-fp8da-aoti-faster.hf.space`
  (already saved in the "Claude" environment). If the free GPU quota is out, it retries; if it still fails,
  the edit **falls back to the still picture** for that scene automatically (zoom still moves it). Tell him.
- Check 3 frames of every clip (`ffmpeg -ss 0.5/1.8/3.2`) for morphing faces or modesty problems; re-run that scene.
- `--frames` writes `tmp/check_*.jpg`; paste them into one contact sheet and **look at it** before the full render:
  captions not covering faces (`caption_pos`), card fits, nothing cut off.
- `--preview` renders faster at lower quality for a quick check.
- New music only if he asks: `python3 scripts/music.py $WD "<style>" 125` (needs `setup.sh ai`, slow), then put the
  file + printed offset into `music`. New sounds: `scripts/sfx.py`. Set `HF_HUB_DISABLE_XET=1`.
- Built-in sounds in `assets/audio`: whoosh, pop, splash, jump, kids, pool, music_party_125bpm.

## 6. Modesty rules (women's / religious events — always check)

Only women and girls; no men or boys anywhere, not even in the background. Long loose sleeves, high necklines,
loose skirts to mid-calf over leggings (also in water). Girls: hair uncovered, braids/ponytails. Married women:
snood/tichel, **Jewish style, not hijab**. Prompt sentence to add:
*"Only women and girls, no men. Everyone in modest clothing: long loose sleeves, high necklines, loose skirts to
mid-calf over leggings; mothers wear colourful Jewish snoods/tichels (not hijab), girls have braids or ponytails."*

## 7. Delivery

1. Send the video with `SendUserFile` (status normal) + a 2–3 line Hebrew summary: what's in it, what he can ask to
   change ("להחליף משפט", "מוזיקה אחרת", "בלי סצנה 3", "גרסה בעברית").
2. Commit `$WD` (brief, scenes, clips, output; **not** `tmp/`) on the session branch, push, and merge into `main`.
3. Changes he asks for later = edit `brief.json` and run `make.py` again (pictures and motion are reused).
   Change only one scene's picture → delete `clips/mN.mp4`, regenerate scene N, `animate.py $WD N`.

## Known traps

- github raw / Google Fonts downloads are blocked; fonts already in `assets/fonts` (Latin: Pacifico, Baloo 2,
  Luckiest Guy, Fredoka; Hebrew+Latin: Rubik Black, Secular One, Suez One, Amatic SC). More fonts: `npm pack @fontsource/<font>`
  and merge the hebrew+latin `.woff` subsets with fontTools (how these were made).
- Memory: every clip is held in RAM (~650 MB each at 1080p); 8 scenes is fine on 15 GB.
- The music offset is where the first beat lands; cuts sit on the beat grid from 0 s.
