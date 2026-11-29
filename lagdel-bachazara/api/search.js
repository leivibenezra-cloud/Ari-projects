import { send, fail, rateLimited, str, cached } from "../server/http.js";
import { literature } from "../server/sources.js";

// GET /api/search?q=...&reviews=1&from=2015&n=8
// Real literature search, no AI. Cached at Vercel's CDN for a day.
export default async function handler(req, res) {
  if (req.method !== "GET") return fail(res, 405, "method", "Method not allowed");
  if (rateLimited(req, "search", 40, 60_000)) return fail(res, 429, "rate", "Too many searches. Wait a minute.");
  const u = new URL(req.url, "http://x");
  const q = str(u.searchParams.get("q") || "", 300).trim();
  if (q.length < 2) return fail(res, 400, "query", "Empty query");
  const reviewsOnly = u.searchParams.get("reviews") === "1";
  const fromYear = Number(u.searchParams.get("from")) || undefined;
  const size = Math.min(Math.max(Number(u.searchParams.get("n")) || 8, 1), 20);
  try {
    const key = JSON.stringify([q, reviewsOnly, fromYear, size]);
    const out = await cached(key, 6 * 3600e3, () => literature(q, { reviewsOnly, fromYear, size }));
    send(res, 200, { query: q, reviewsOnly, ...out }, "public, s-maxage=86400, stale-while-revalidate=604800");
  } catch (e) {
    fail(res, 502, "sources_down", "The research databases did not respond. Try again in a minute.");
  }
}
