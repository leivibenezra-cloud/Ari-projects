import { body, send, fail, onlyMethod, rateLimited, accessOk, str } from "../server/http.js";
import { chat } from "../server/providers.js";
import { answerMessages, MODES } from "../server/prompts.js";
import { cleanHistory, pickLang } from "../server/conversation.js";

const cleanSource = (s) => ({
  title: str(s.title, 400), type: str(s.type, 40), journal: str(s.journal, 200),
  year: Number(s.year) || null, preprint: Boolean(s.preprint), abstract: str(s.abstract, 1700),
});
const cleanMed = (m) => ({ title: str(m.title, 200), summary: str(m.summary, 1500) });

// POST /api/answer { messages, question, sources, medline, mode, lang, searched }
// sources are the records /api/search returned; the client renders cards from them,
// so the model can only point at them by number.
export default async function handler(req, res) {
  if (!onlyMethod(req, res, "POST")) return;
  if (!accessOk(req)) return fail(res, 401, "access", "Access code required");
  if (rateLimited(req, "ai", 40, 10 * 60_000)) return fail(res, 429, "rate", "Too many questions in a short time. Wait a few minutes.");
  const b = body(req);
  const question = str(b.question, 2000).trim();
  if (!question) return fail(res, 400, "question", "Empty question");
  const sources = (Array.isArray(b.sources) ? b.sources : []).slice(0, 10).map(cleanSource);
  const medline = (Array.isArray(b.medline) ? b.medline : []).slice(0, 2).map(cleanMed);
  const mode = MODES[b.mode] ? b.mode : "simple";
  const lang = pickLang(b.lang, null, question);
  try {
    const out = await chat(answerMessages({
      history: cleanHistory(b.messages, 8), question, sources, medline, mode, lang, searched: Boolean(b.searched),
    }), { maxTokens: mode === "simple" ? 1400 : 2600, temperature: 0.3, effort: "medium" });
    // Drop citation numbers that point at nothing: the model cannot cite what was not retrieved.
    let invalid = 0;
    const answer = out.content.replace(/\[(M?)(\d{1,2})\]/g, (m, isM, n) => {
      const ok = isM ? Number(n) >= 1 && Number(n) <= medline.length : Number(n) >= 1 && Number(n) <= sources.length;
      if (!ok) invalid++;
      return ok ? m : "";
    });
    const cited = [...new Set([...answer.matchAll(/\[(\d{1,2})\]/g)].map((m) => Number(m[1])))].sort((a, b) => a - b);
    send(res, 200, { answer, cited, invalidCitationsRemoved: invalid, lang, mode, provider: out.provider, model: out.model, truncated: Boolean(out.truncated) });
  } catch (e) {
    console.error("[%s] provider error:", "api/answer.js", e.provider, e.status, String(e.message).slice(0, 300));
    if (e.code === "no_provider") return fail(res, 503, "no_provider", "No AI provider is configured on the server.");
    if (e.status === 429) return fail(res, 429, "quota", "The free AI quota is used up for now. Try again later.");
    fail(res, 502, "ai_down", "The AI service did not respond.");
  }
}
