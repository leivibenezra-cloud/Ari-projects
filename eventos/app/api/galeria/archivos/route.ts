import { NextResponse } from "next/server";
import { head, del } from "@vercel/blob";
import { dbKey } from "@/lib/auth";
import { rpc, DbError } from "@/lib/db";
import { participante, prefijo, firmar } from "@/lib/galeria";

type Item = { id: string; nombre: string; tipo: string; pathname: string; estado: string; propia: boolean; creado: string };
const no = () => NextResponse.json({ error: "No autorizado" }, { status: 401 });

/** Gallery for a registered participant: approved files + her own pending ones, with short-lived links. */
export async function GET(req: Request) {
  const evento = new URL(req.url).searchParams.get("evento") ?? "";
  const id = await participante(evento);
  if (!id) return no();
  const rows = await rpc<Item[]>("eventos_media_lista", { p_key: dbKey(), p_evento: evento, p_inscripcion: id });
  const urls = await firmar(rows.map((r) => r.pathname));
  return NextResponse.json(rows.map(({ pathname, ...r }) => ({ ...r, src: urls[pathname] })), { headers: { "Cache-Control": "no-store" } });
}

/** Registers a finished upload (checks it is really in her folder), or deletes one of her own files. */
export async function POST(req: Request) {
  const b = await req.json().catch(() => ({}));
  const evento = String(b.evento ?? "");
  const id = await participante(evento);
  if (!id) return no();
  try {
    if (b.accion === "borrar") {
      const url = await rpc<string | null>("eventos_media_borrar_propia", { p_key: dbKey(), p_id: b.id, p_inscripcion: id });
      if (url) await del(url).catch(() => {});
      return NextResponse.json({ ok: true });
    }
    const pathname = String(b.pathname ?? "");
    if (!pathname.startsWith(prefijo(evento, id))) return no();
    const h = await head(pathname);
    const tipo = h.contentType.startsWith("video/") ? "video" : "foto";
    try {
      await rpc("eventos_media_agregar", { p_key: dbKey(), p_evento: evento, p_inscripcion: id, p_tipo: tipo, p_pathname: h.pathname, p_url: h.url, p_tamano: h.size });
    } catch (e) {
      await del(h.url).catch(() => {});
      throw e;
    }
    return NextResponse.json({ ok: true });
  } catch (e) {
    const msg = e instanceof DbError && e.status < 500 ? e.message : "No se pudo guardar. Probá de nuevo.";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
