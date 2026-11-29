// Talks to the /api functions. Errors come back as { code, message } with Hebrew text.

const MSG = {
  access: "צריך קוד כניסה. אפשר להזין אותו בהגדרות.",
  no_provider: "שירות ה־AI עוד לא מחובר לאתר. בהגדרות יש הסבר איך לחבר אותו בחינם.",
  quota: "המכסה החינמית של שירות ה־AI נגמרה לעכשיו. נסה שוב בעוד כמה דקות, או מחר.",
  rate: "יותר מדי בקשות בזמן קצר. חכה דקה ונסה שוב.",
  ai_down: "שירות ה־AI לא ענה. נסה שוב בעוד רגע.",
  sources_down: "מאגרי המחקר לא ענו. נסה שוב בעוד דקה.",
  offline: "אין חיבור לאינטרנט, או שהשרת לא זמין.",
  unknown: "משהו השתבש. נסה שוב.",
};

export class ApiError extends Error {
  constructor(code, status) { super(MSG[code] || MSG.unknown); this.code = code; this.status = status; }
}

let accessCode = "";
export const setAccessCode = (c) => { accessCode = c || ""; };

async function req(path, opts = {}) {
  let r;
  try {
    r = await fetch(path, {
      ...opts,
      headers: { ...(opts.body ? { "Content-Type": "application/json" } : {}), ...(accessCode ? { "x-access-code": accessCode } : {}), ...(opts.headers || {}) },
    });
  } catch { throw new ApiError("offline", 0); }
  let data = null;
  try { data = await r.json(); } catch { /* non-JSON */ }
  if (!r.ok) throw new ApiError(data?.error?.code || (r.status === 404 ? "offline" : "unknown"), r.status);
  return data;
}

export const status = () => req("../api/status");
export const plan = (question, messages, lang) => req("../api/plan", { method: "POST", body: JSON.stringify({ question, messages, lang }) });
export const answer = (payload) => req("../api/answer", { method: "POST", body: JSON.stringify(payload) });
export const search = (q, { reviews = true, from = "", n = 8 } = {}) =>
  req("../api/search?" + new URLSearchParams({ q, reviews: reviews ? "1" : "0", n: String(n), ...(from ? { from } : {}) }));
export const topic = (term, lang = "en") => req("../api/topic?" + new URLSearchParams({ term, lang }));
