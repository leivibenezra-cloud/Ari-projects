import { body, send, fail, onlyMethod, rateLimited, accessOk, str } from "../server/http.js";
import { chat, parseJson } from "../server/providers.js";
import { planMessages } from "../server/prompts.js";
import { screen } from "../server/safety.js";
import { cleanHistory, pickLang } from "../server/conversation.js";

// POST /api/plan { messages, question, lang } -> { plan, risk }
export default async function handler(req, res) {
  if (!onlyMethod(req, res, "POST")) return;
  if (!accessOk(req)) return fail(res, 401, "access", "Access code required");
  if (rateLimited(req, "ai", 40, 10 * 60_000)) return fail(res, 429, "rate", "Too many questions in a short time. Wait a few minutes.");
  const b = body(req);
  const question = str(b.question, 2000).trim();
  if (!question) return fail(res, 400, "question", "Empty question");
  const history = cleanHistory(b.messages, 6);
  const quickRisk = screen(question);
  try {
    const out = await chat(planMessages(history, question), { json: true, maxTokens: 700, temperature: 0, effort: "low" });
    const p = parseJson(out.content) || {};
    const queries = (Array.isArray(p.queries) ? p.queries : []).map((q) => str(q, 160).replace(/["()]/g, " ").trim()).filter(Boolean).slice(0, 3);
    const modelRisk = ["self_harm", "medical_emergency"].includes(p.risk) ? (p.risk === "medical_emergency" ? "medical" : "self_harm") : "none";
    const plan = {
      language: pickLang(b.lang, p.language, question),
      needsResearch: p.needs_research !== false && queries.length > 0,
      domains: (Array.isArray(p.domains) ? p.domains : []).map((d) => str(d, 30)).slice(0, 6),
      queries,
      medlineTerm: str(p.medline_term || "", 60),
      restated: str(p.restated || "", 300),
    };
    send(res, 200, { plan, risk: quickRisk !== "none" ? quickRisk : modelRisk, provider: out.provider, model: out.model });
  } catch (e) {
    console.error("[%s] provider error:", "api/plan.js", e.provider, e.status, String(e.message).slice(0, 300));
    if (e.code === "no_provider") return fail(res, 503, "no_provider", "No AI provider is configured on the server.");
    if (e.status === 429) return fail(res, 429, "quota", "The free AI quota is used up for now. Try again later.");
    // Planner down: still return the safety screen so the client can show help.
    fail(res, 502, "ai_down", "The AI service did not respond.");
  }
}
