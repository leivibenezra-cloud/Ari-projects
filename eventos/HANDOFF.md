# Or Meir – eventos: sitio de inscripción + gestión (handoff)

Site for Leivi's mother's events, organization name **Or Meir** (ארגון אור מאיר; logo coming from Leivi later, for now the two-circle mark).
Multi-event since 2026-12-07: `/` lists upcoming published events, `/e/<id>` is one event's page + registration, `/gestion` (organizer only) switches between events and creates/edits them ("Nuevo evento").
The only real event so far is AQUAFUN (`aquafun-2026-12-24`); the organizer adds the rest herself.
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
Own schema `eventos` (NOT exposed to the API). Tables: `eventos.eventos` (one row per event: titulo, lugar, fecha,
horario jsonb [{hora,texto}], precio, edad_min, cupo, cupos_limitados, nota, telefono, whatsapp_nombre, whatsapp,
publicado, abierto), `eventos.inscripciones` (FK `evento`), `eventos.config` (sha256 of the server key).
Access only via SECURITY DEFINER functions in `public`: `eventos_publicos()` and `eventos_inscribir(p_evento,…)` (public;
checks published/open/date/cupo, edad_min, under 18 needs adult, duplicates, 30/min cap); admin (need `EVENTOS_DB_KEY`,
server-side only): `eventos_admin_eventos`, `eventos_admin_guardar`, `eventos_admin_lista(p_key,p_evento)`,
`eventos_admin_agregar(p_key,p_evento,…)`, `eventos_admin_estado`, `eventos_admin_borrar`.
Event pages always show "Solo para mujeres" and "Con recato" (Leivi's rule for these events).

## Env (Vercel)
`SUPABASE_URL`, `SUPABASE_KEY` (publishable), `EVENTOS_DB_KEY` (secret, its sha256 is in eventos.config),
`ADMIN_PASSWORD` (secret). Session cookie = HMAC(EVENTOS_DB_KEY, ADMIN_PASSWORD): changing the password logs everyone out.

## Open (waiting for Leivi)
- Logo (Leivi will upload it): replace `Logo` in `app/icons.tsx`.
- Payment details: confirmation page sends to the event's WhatsApp contact for payment (my assumption, told Leivi).
- AQUAFUN cupo: unknown; organizer can set it in "Editar evento".
- Hebrew version later (`lang`, RTL); fonts: Rubik has Hebrew, Bricolage does not.
