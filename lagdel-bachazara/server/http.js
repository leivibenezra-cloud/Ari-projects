// Small helpers shared by the /api functions: JSON replies, input limits,
// best-effort rate limiting and the optional access code.

export function send(res, status, body, cache = "no-store") {
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", cache);
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.statusCode = status;
  res.end(JSON.stringify(body));
}

export const fail = (res, status, code, message) => send(res, status, { error: { code, message } });

export function onlyMethod(req, res, method) {
  if (req.method === method) return true;
  res.setHeader("Allow", method);
  fail(res, 405, "method", "Method not allowed");
  return false;
}

export function body(req) {
  const b = req.body;
  if (b && typeof b === "object") return b;
  try { return JSON.parse(b || "{}"); } catch { return {}; }
}

export const str = (v, max) => (typeof v === "string" ? v.slice(0, max) : "");

export function ipOf(req) {
  const f = req.headers["x-forwarded-for"];
  return (Array.isArray(f) ? f[0] : f || "").split(",")[0].trim() || req.socket?.remoteAddress || "?";
}

// Per-instance sliding window. Serverless instances don't share memory, so this
// slows abuse down but is not a hard global limit (documented in README).
const hits = new Map();
export function rateLimited(req, bucket, max, windowMs) {
  const key = bucket + ":" + ipOf(req);
  const now = Date.now();
  const list = (hits.get(key) || []).filter((t) => now - t < windowMs);
  list.push(now);
  hits.set(key, list);
  if (hits.size > 5000) hits.clear();
  return list.length > max;
}

// When ACCESS_CODE is set in Vercel, AI routes need the same code in the
// x-access-code header. Constant-time compare.
export function accessOk(req) {
  const code = process.env.ACCESS_CODE;
  if (!code) return true;
  const got = String(req.headers["x-access-code"] || "");
  if (got.length !== code.length) return false;
  let diff = 0;
  for (let i = 0; i < code.length; i++) diff |= code.charCodeAt(i) ^ got.charCodeAt(i);
  return diff === 0;
}

// Tiny TTL cache per instance; the CDN cache (Cache-Control s-maxage) does the heavy lifting.
const memo = new Map();
export async function cached(key, ttlMs, fn) {
  const hit = memo.get(key);
  if (hit && Date.now() - hit.t < ttlMs) return hit.v;
  const v = await fn();
  memo.set(key, { t: Date.now(), v });
  if (memo.size > 500) memo.delete(memo.keys().next().value);
  return v;
}
