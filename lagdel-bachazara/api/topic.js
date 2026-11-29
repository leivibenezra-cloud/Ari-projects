import { send, fail, rateLimited, str, cached } from "../server/http.js";
import { medline } from "../server/sources.js";

// GET /api/topic?term=stress&lang=en|es -> MedlinePlus health topic summaries.
export default async function handler(req, res) {
  if (req.method !== "GET") return fail(res, 405, "method", "Method not allowed");
  if (rateLimited(req, "topic", 40, 60_000)) return fail(res, 429, "rate", "Too many requests. Wait a minute.");
  const u = new URL(req.url, "http://x");
  const term = str(u.searchParams.get("term") || "", 80).trim();
  const lang = u.searchParams.get("lang") === "es" ? "es" : "en";
  if (!term) return fail(res, 400, "term", "Missing term");
  try {
    const items = await cached("mlp:" + lang + term, 12 * 3600e3, () => medline(term, lang, 3));
    send(res, 200, { term, lang, items }, "public, s-maxage=86400, stale-while-revalidate=604800");
  } catch {
    fail(res, 502, "sources_down", "MedlinePlus did not respond. Try again later.");
  }
}
