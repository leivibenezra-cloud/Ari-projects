# Leivi's projects: the map

Updated 2026-12-06. Read this first in any session, then the project's own HANDOFF.
Rules for every session: Hebrew replies, phone only, clickable links, never ask Leivi to run commands.
**Never delete a branch, project or database without Leivi's explicit approval of that exact item.**

## Projects

| Project | Code | Live | Data | Notes file |
|---|---|---|---|---|
| **LeiviTOP** (movies & series site) | `streaming-platform` (private), `main` | Vercel `leivitop-v2` | Supabase "leivibenezra-cloud's Project" (tables movies, user_state, reviews, ...) | `streaming-platform/HANDOFF.md` |
| **Aribot** (Telegram bot that serves LeiviTOP's own videos) | `Aribot` (private), `main` | Render service `Aribot` (aribot.onrender.com) | Telegram storage channel | `Aribot/README.md` + LeiviTOP HANDOFF |
| **EFRA Hair & Nails** (business site) | `Efra-naylis-and-hair` (private), `main` | Vercel `efra-naylis-and-hair` | Supabase "Efra hair nails" | `docs/HANDOFF_STATUS_HE.md` |
| **לגדל בחזרה** (site + research assistant) | `my-proxy`, folder `lagdel-bachazara/` | Vercel `lagdel-bachazara` | none | `lagdel-bachazara/HANDOFF.md` |
| **הסט הבא** (training app for a friend: website + Android APK) | `my-proxy`, folder `haset-haba/` | Vercel `haset-haba` (https://haset-haba.vercel.app) | on the phone only | `haset-haba/HANDOFF.md` |
| **AQUAFUN** (promo video, finished) | `my-proxy`, folder `aquafun/` | - | - | `aquafun/HANDOFF.md` |
| **Promo videos** (new ones) | `my-proxy`, folder `videos/<name>/` | - | - | skill `promo-video` |
| **The proxy** | `my-proxy`, `app.py` | Render service `my-proxy` | - | - |
| **search-movies** (old Telegram bot, last change 2026-02) | `search-movies` | not deployed | - | `README.md` |

One more small Vercel project exists whose code is only on Vercel (not in GitHub); see Vercel's project list.

## Other accounts
- Railway: project `gracious-gratitude`, empty (no services).
- Render free plan: 5 GB outbound a month; streaming video through Aribot used it up once (2026-11-17).

## Branches
Each repo's `main` holds the finished work. `claude/...` branches are leftovers of past sessions; their work is
in `main` unless listed below. They are kept (not deleted) on purpose.

Kept as restore points (EFRA): `live-before-redesign`, `checkpoint-2026-11-16-arch`, `checkpoint-2026-11-19-before-apple`.

Side work not in `main` (waiting for Leivi's decision), as of 2026-12-06:
- `streaming-platform` `claude/elegant-noether-wclr33`: CinemaOS and VixSrc embed servers.
- `streaming-platform` `claude/zen-babbage-v1fv4a`: standalone 3D "Soda" landing page at `/soda/`.
- `streaming-platform` `claude/perplexity-agent-api-p6o2qb`: Perplexity answers, written for the OLD site (pre-rewrite).
- `streaming-platform` `claude/tender-thompson-089dc5`: skill `zachdfilms` (already in `my-proxy/.claude/skills`).
- `streaming-platform` `claude/keen-hamilton-6up9pn`, `claude/kind-wright-w8s5r7`, `claude/zapier-mcp-setup-v5wo4b`:
  one HANDOFF note each (Railway/Vercel e-mails, Watchmen S1E5 link, "build recurring automations in Zapier").
- `my-proxy` `claude/vibrant-brown-zgshi9`: personal skills added then moved to another repo; nothing left.
