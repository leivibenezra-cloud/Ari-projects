# מבצע: לגדל בחזרה את הזין

Source of https://lagdel-bachazara.vercel.app (Vercel project `lagdel-bachazara`).
Static site, no build step: `index.html`, `css/site.css`, `js/*.js` (ES modules), `img/`, `fonts/`.

- `original/index.html` - the site as it was before the 2026-11-29 redesign. Reference only.
- `js/original-content.js` - the 30 tasks, week names and 12 prompts. Rewritten 2026-11-29 in the new voice (the old wording is in `original/index.html`). Edit freely, but keep order, count, times and the "1. ... 2. ..." step format.
- `js/data.js` - everything else the page says (week intros, photo captions, extra prompts, habits, hard-day guides).
- `js/store.js` - localStorage only. Keeps the original keys (`mission30_tasks_v3`, `mission30_journal_v1`, `mission30_review`) so old progress carries over; migrates `mission30_habits` into `mission30_habits_v2` (per date).
- `js/app.js` - rendering and interactions.

The 30-day program (tasks, journal, habits) sends nothing anywhere: no analytics, no accounts. The only server code is the research assistant below.

Photos: Unsplash (Unsplash License), saved locally as WebP 800/1600w. Fonts: Heebo, Cormorant Garamond (OFL, licences in `fonts/`).

Local preview: `python3 -m http.server` in this folder.

## גוף ונפש: research assistant (`/mind/`, added 2026-11-29)

Educational Q&A on psychology, biology, medicine and neuroscience, grounded in real literature.

**Flow per question** (client orchestrates, so each step is visible to the user):
1. `POST /api/plan` - AI classifies the question, writes 1-3 English search queries, flags risk. A regex screen (`server/safety.js`) runs first and does not depend on the AI.
2. `GET /api/search` - Europe PMC (title+abstract, two passes: default order + most cited), PubMed E-utilities as fallback. Scored by study type (guideline > meta-analysis > systematic review > RCT > review), citations, recency. CDN-cached 24h.
3. `GET /api/topic` - MedlinePlus health topic summary (en/es).
4. `POST /api/answer` - AI writes the answer from the retrieved abstracts only, with fixed evidence-level headings. Citation numbers that point to nothing are stripped on the server. Source cards are built from API metadata, never from model text.

`/api/status` reports which providers are configured (names only).

**AI providers** (`server/providers.js`, all OpenAI-compatible, tried in order):
| Env var | Provider | Notes |
|---|---|---|
| `GROQ_API_KEY` (+ optional `GROQ_MODEL`, default `openai/gpt-oss-120b`) | Groq free tier | No retention by default, no training on API data (Groq docs). Free-tier limits are per model; check console.groq.com/settings/limits |
| `OPENROUTER_API_KEY` (+ `OPENROUTER_MODEL`, comma-separated fallbacks; default nemotron-3-ultra, gemma-4-31b, openrouter/free) | OpenRouter `:free` models | 50 requests/day free (2 per question); free providers may log prompts |
| `LLM_BASE_URL` + `LLM_MODEL` (+ `LLM_API_KEY`) | Any OpenAI-compatible server | e.g. a local Ollama/LM Studio exposed via tunnel |

GitHub Models was retired by GitHub on 2026-07-30 (endpoint now answers plain "OK"). Gemini free tier was rejected: Google's terms allow human review of free-tier prompts and ask not to send sensitive data.

**Other env vars**: `ACCESS_CODE` (recommended; AI routes require it in `x-access-code`), `NCBI_API_KEY` (optional, raises PubMed limit from 3 to 10 req/s).

**Free limits**: Europe PMC no key; PubMed 3 req/s; MedlinePlus 85 req/min/IP; Vercel Hobby ~1M function invocations/month (paused, not billed, if exceeded).

**Privacy**: questions go to the AI provider and search terms to the literature APIs. Conversations are saved only in the browser and only after the user opts in. Nothing else on the site is sent anywhere.

**Known limits**: abstracts only (no full text); rate limiting is per serverless instance (best effort); free AI models write weaker Hebrew than paid ones; ICD-11 not integrated (needs WHO registration).

Local dev: `NODE_USE_ENV_PROXY=1 node scripts/dev.mjs` (set the env vars above in the shell).
