import { str } from "./http.js";

// Last turns only, roles whitelisted, sizes capped: keeps prompts small and safe.
export function cleanHistory(messages, keep = 10) {
  if (!Array.isArray(messages)) return [];
  return messages
    .filter((m) => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string" && m.content.trim())
    .slice(-keep)
    .map((m) => ({ role: m.role, content: str(m.content, m.role === "assistant" ? 2500 : 2000) }));
}

export const pickLang = (wanted, detected, text) => {
  if (["he", "es", "en"].includes(wanted)) return wanted;
  if (["he", "es", "en"].includes(detected)) return detected;
  if (/[֐-׿]/.test(text)) return "he";
  if (/[ñáéíóú¿¡]/i.test(text)) return "es";
  return "en";
};
