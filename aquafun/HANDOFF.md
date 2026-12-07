# AQUAFUN – promo video (handoff)

Owner: Leivi (phone only, reply in Hebrew, no terminal commands for him).
The video is for his mother's event: a women-only (צניעות) Jewish water-park day,
**AQUAFUN – Parque Acuático Tigre, jueves 24 de diciembre**, organizer contact Valeria.
All on-screen text is in **Spanish**. Format: vertical 9:16, 1080x1920, for WhatsApp status / Instagram.

## Reusable skill (2026-12-06)
The whole recipe is now the skill `.claude/skills/promo-video/` (one `brief.json` per video, `make.py` builds it).
This video's brief is `examples/aquafun/brief.json` there and rebuilds the same timeline. New videos go in `videos/<name>/`.

## Status (2026-12-06): DONE
Final approved video: `output/aquafun_final_sin_voz.mp4` (26 s).
- The owner asked to **remove the narration**: the final version has music + water-park sounds + SFX, no voice.
  (The voice lines exist in `audio/va.wav`, `audio/vb.wav` if he ever wants them back.)
- Text style chosen by the owner: **style 4** (script line in Pacifico white with pink outline +
  big word in Baloo 2 ExtraBold with light-blue gradient and white outline). See `scenes/estilos_texto.jpg`.

## v2 (2026-12-06, mother's requests)
Final now: `output/aquafun_final_v2.mp4` (same 26 s, no voice).
- Scene 14.4 s caption: "¡Vení con tu familia y amigas / a pasar un día / ¡INOLVIDABLE!".
- Valeria's WhatsApp number big: on the info card (135 px) and on the finale under "¡Las ESPERAMOS!" (150 px, green pill + number).
- `scripts/edit.py`, `timeline.json`, `mix.py` updated (extra pops). Needs `pip install scipy`.
- The skill's `examples/aquafun/brief.json` still describes v1.

## Modesty rules (must keep in any change)
Only women and girls, no men. Long loose sleeves, high necklines, loose skirts to mid-calf over leggings.
Girls with uncovered hair (braids/ponytails); mothers with snood/tichel (Jewish style, NOT hijab).
Check every generated frame before using it.

## Pipeline (all free)
1. **Scenes** (`scenes/s1..s5.png`): Pixar-style stills from Figma `generate_image` (file "Aquafun video").
   s1 bus arrival, s2 slide, s3 lazy river mother+daughter, s4 giant bucket splash, s5 group waving.
   Full-res images were pulled with Figma `get_screenshot` + `enableBase64Response` (figma.com asset URLs are blocked by the proxy).
2. **Real motion** (`clips/m1..m5.mp4`, 480x832 16 fps): Hugging Face Space
   `zerogpu-aoti/wan2-2-fp8da-aoti-faster` (Wan 2.2 image-to-video) via `gradio_client`, script `scripts/wan.py`.
   Uses the owner's free HF token, saved as a network secret for that host. ~35 s per clip.
3. **Music** `audio/m2_2.wav` (MusicGen small, 125 bpm, `scripts/music2.py`);
   **SFX** kids/pool/jump/splash (AudioLDM `cvssp/audioldm-m-full`, `scripts/sfx2.py`);
   whoosh/pop synthesized with numpy. Set `HF_HUB_DISABLE_XET=1` when downloading HF models.
4. **Voice (not used in final)**: Chatterbox multilingual in its own venv (`scripts/tts.py`),
   needs `setuptools<81` for the watermarker. Piper es_AR daniela was too robotic.
5. **Edit** `scripts/edit.py` + `scripts/timeline.json`: beat-synced cuts (125 bpm, beat 0.48 s),
   zoom/whip/spin/flash transitions, beat pulse, animated captions, bubbles/sparkles, animated info card,
   finale "¡LAS ESPERAMOS!" with confetti. Frames rendered in Python (PIL) and piped to ffmpeg.
6. **Mix** `scripts/mix.py` (no narration) and mux.

To rebuild: `bash aquafun/scripts/restore.sh`, then the command it prints.

## Environment notes
Network hosts added to the "Claude" environment for this work (owner said to keep them):
ai-gateway.vercel.sh (Vercel AI Gateway key saved; Vercel AI credit balance is $0, unused),
huggingface.co, zerogpu-aoti-wan2-2-fp8da-aoti-faster.hf.space (HF token saved),
us.aws.cdn.hf.co, cas-bridge.xethub.hf.co, cdn-lfs.hf.co, cdn-lfs-us-1.hf.co.
ElevenLabs (2026-12-06): key saved as network secret for api.elevenlabs.io (header xi-api-key, free tier 10k chars/month). Tested TTS OK. Suno has no official API: owner makes songs in the app and sends the file.
Figma Weave could not be linked from the phone (it requires desktop).

## Event details used on screen
B"SD · AQUAFUN · Parque Acuático Tigre · Jueves 24 de diciembre · Salida 8:15 · Regreso 15:00 ·
Juegos acuáticos de 9:00 a 14:00 · Entrada $65.000 · Solo para mujeres · Con recato · Desde 16 años
(menores, con una adulta responsable) · Cupos limitados · Inscripción previa 11 6675 9209 ·
WhatsApp Valeria 11 3563 8662 · El maser será para la organización Or Meir.
