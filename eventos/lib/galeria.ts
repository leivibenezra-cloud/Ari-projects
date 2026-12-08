import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { issueSignedToken, presignUrl } from "@vercel/blob";

/** Participant session for one event's gallery: cookie "g-<evento>" = "<inscripcionId>.<hmac>". */
const name = (evento: string) => "g-" + evento;
const sig = (evento: string, id: string) =>
  createHmac("sha256", process.env.EVENTOS_DB_KEY!).update("galeria:" + evento + ":" + id).digest("hex");

export async function setParticipante(evento: string, id: string) {
  (await cookies()).set(name(evento), `${id}.${sig(evento, id)}`, {
    httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 180,
  });
}

/** Returns the registration id if the visitor proved she is registered to this event. */
export async function participante(evento: string): Promise<string | null> {
  const v = (await cookies()).get(name(evento))?.value;
  if (!v) return null;
  const [id, s] = v.split(".");
  if (!id || !s) return null;
  const want = Buffer.from(sig(evento, id)), got = Buffer.from(s);
  return want.length === got.length && timingSafeEqual(want, got) ? id : null;
}

export const prefijo = (evento: string, inscripcion: string) => `ev/${evento}/${inscripcion}/`;

/** Short-lived (2 h) signed links to read private files. The store key never leaves the server. */
export async function firmar(pathnames: string[]): Promise<Record<string, string>> {
  if (pathnames.length === 0) return {};
  const t = await issueSignedToken({ pathname: "*", operations: ["get"], validUntil: Date.now() + 2 * 3600e3 });
  const out: Record<string, string> = {};
  await Promise.all(pathnames.map(async (p) => {
    out[p] = (await presignUrl(t, { operation: "get", pathname: p, access: "private" })).presignedUrl;
  }));
  return out;
}
