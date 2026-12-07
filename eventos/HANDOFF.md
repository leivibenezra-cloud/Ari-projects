# AQUAFUN – sitio de inscripción + gestión (handoff)

Site for Leivi's mother's events. Public page (everyone) + `/gestion` (organizer only).
Only facts Leivi gave go on the site (from the AQUAFUN flyer, see `aquafun/HANDOFF.md`). **Never invent events, names,
numbers, testimonials or copy.** Missing facts: ask him.

## Live
- **https://aquafun-tigre.vercel.app** (organizer: /gestion). Live since 2026-12-07, tested end to end (register, login, list, delete).
- Vercel project `aquafun-tigre` (`prj_FQx5PJYTFeMTkb4chUSxIQbLeoMd`) (team `team_GonykhIsIa9y9x1x6doilUQb`), Root Directory `eventos`. Production deployed with `create_deployment` from branch `claude/practical-tesla-bba06q` (Vercel's production branch is `main`). Vercel Authentication only on previews.
- Organizer page: `/gestion`, password = Vercel env `ADMIN_PASSWORD` (Leivi has it; never commit it).

## Stack
Next.js (App Router) + TypeScript, plain CSS (`app/globals.css`, tokens at top), self-hosted fonts (@fontsource).
Design approved as prototype on canvas https://claude.ai/artifact/Lq6p69ZgYqrTVrfojVGLbY (no photos – Leivi asked to remove them).

## Data (Supabase)
Project "leivibenezra-cloud's Project" (`ndqxdjsswhqfpekaaewb`, same as LeiviTOP – free plan allows only 2 projects).
Own schema `eventos` (NOT exposed to the API). Tables: `eventos.inscripciones`, `eventos.config` (sha256 of the server key).
Access only via SECURITY DEFINER functions in `public`: `eventos_inscribir` (public, checks age ≥16, minors 16–17 need
adult, duplicates, 30/min cap), `eventos_admin_lista|estado|agregar|borrar` (need `EVENTOS_DB_KEY`, server-side only).
Event id is hard-coded `aquafun-2026-12-24` in the SQL functions.

## Env (Vercel)
`SUPABASE_URL`, `SUPABASE_KEY` (publishable), `EVENTOS_DB_KEY` (secret, its sha256 is in eventos.config),
`ADMIN_PASSWORD` (secret). Session cookie = HMAC(EVENTOS_DB_KEY, ADMIN_PASSWORD): changing the password logs everyone out.

## Open (waiting for Leivi)
- Business name (site shows only the logo mark).
- Number of places (cupo) and payment details: confirmation page sends to Valeria's WhatsApp for payment.
- Hebrew version later (`lang`, RTL); fonts: Rubik has Hebrew, Bricolage does not.
