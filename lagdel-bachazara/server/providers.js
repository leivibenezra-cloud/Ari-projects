// Provider-independent AI layer. Every provider speaks the OpenAI-compatible
// /chat/completions format; adding one is one entry here plus env vars in Vercel.
// Keys live only in server env vars, never in the browser.

function list() {
  const env = process.env;
  const out = [];
  if (env.GROQ_API_KEY) out.push({
    name: "Groq", base: "https://api.groq.com/openai/v1", key: env.GROQ_API_KEY,
    model: env.GROQ_MODEL || "openai/gpt-oss-120b", reasoning: true,
  });
  // GitHub Models: free tier for personal GitHub accounts (fine-grained token with "Models: read").
  const ghKey = env.GITHUB_MODELS_TOKEN || env.GITHUB_MODELS_KEY; // either name works
  if (ghKey) out.push({
    name: "GitHub Models", base: "https://models.github.ai/inference", key: ghKey,
    model: env.GITHUB_MODEL || "openai/gpt-4.1-mini",
    headers: { Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28" },
  });
  if (env.OPENROUTER_API_KEY) out.push({
    name: "OpenRouter", base: "https://openrouter.ai/api/v1", key: env.OPENROUTER_API_KEY,
    model: env.OPENROUTER_MODEL || "openai/gpt-oss-120b:free",
    headers: { "X-Title": "lagdel-research" },
  });
  // Any other OpenAI-compatible endpoint, e.g. a local Ollama/LM Studio server exposed to Vercel.
  if (env.LLM_BASE_URL && env.LLM_MODEL) out.push({
    name: "Custom", base: env.LLM_BASE_URL.replace(/\/$/, ""), key: env.LLM_API_KEY || "", model: env.LLM_MODEL,
  });
  return out;
}

export const configured = () => list().map((p) => ({ name: p.name, model: p.model }));

class ProviderError extends Error {
  constructor(message, status, provider) { super(message); this.status = status; this.provider = provider; }
}

async function call(p, messages, { json, maxTokens, temperature, effort }) {
  const payload = { model: p.model, messages, max_tokens: maxTokens, temperature };
  if (json) payload.response_format = { type: "json_object" };
  if (p.reasoning && /gpt-oss/.test(p.model) && effort) payload.reasoning_effort = effort;
  const go = (body) => fetch(p.base + "/chat/completions", {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(p.key ? { Authorization: "Bearer " + p.key } : {}), ...(p.headers || {}) },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(50000),
  });
  let r = await go(payload);
  if (r.status === 400) { // some models reject optional params: retry once without them
    const { response_format, reasoning_effort, ...plain } = payload;
    r = await go(plain);
  }
  if (!r.ok) {
    const text = await r.text().catch(() => "");
    throw new ProviderError(`${p.name} ${r.status}: ${text.slice(0, 200)}`, r.status, p.name);
  }
  const raw = await r.text();
  let d;
  try { d = JSON.parse(raw); }
  catch { throw new ProviderError(`${p.name}: non-JSON reply (${r.status}): ${raw.slice(0, 120)}`, 502, p.name); }
  const content = d.choices?.[0]?.message?.content;
  if (!content) throw new ProviderError(`${p.name}: empty answer`, 502, p.name);
  return { content, provider: p.name, model: d.model || p.model };
}

// Tries providers in order; moves on after rate limits, timeouts and server errors.
export async function chat(messages, opts = {}) {
  const providers = list();
  if (!providers.length) { const e = new ProviderError("No AI provider configured", 503, null); e.code = "no_provider"; throw e; }
  const o = { json: false, maxTokens: 1800, temperature: 0.3, ...opts };
  let last;
  for (const p of providers) {
    try { return await call(p, messages, o); }
    catch (e) { last = e; if (e.status && e.status < 500 && e.status !== 429 && e.status !== 408) break; }
  }
  throw last;
}

export function parseJson(text) {
  try { return JSON.parse(text); } catch { /* fall through */ }
  const m = String(text).match(/\{[\s\S]*\}/);
  if (m) { try { return JSON.parse(m[0]); } catch { /* fall through */ } }
  return null;
}
