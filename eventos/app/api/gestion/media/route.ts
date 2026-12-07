import { NextResponse } from "next/server";
import { del } from "@vercel/blob";
import { isAdmin, dbKey } from "@/lib/auth";
import { rpc } from "@/lib/db";
import { firmar } from "@/lib/galeria";

type Item = { id: string; nombre: string; tipo: string; pathname: string; estado: string; tamano: number; creado: string };
const no = () => NextResponse.json({ error: "No autorizado" }, { status: 401 });

export async function GET(req: Request) {
  if (!(await isAdmin())) return no();
  const evento = new URL(req.url).searchParams.get("evento") ?? "";
  const rows = await rpc<Item[]>("eventos_admin_media", { p_key: dbKey(), p_evento: evento });
  const urls = await firmar(rows.map((r) => r.pathname));
  return NextResponse.json(rows.map(({ pathname, ...r }) => ({ ...r, src: urls[pathname] })), { headers: { "Cache-Control": "no-store" } });
}

export async function POST(req: Request) {
  if (!(await isAdmin())) return no();
  const b = await req.json().catch(() => ({}));
  try {
    if (b.accion === "aprobar") await rpc("eventos_admin_media_aprobar", { p_key: dbKey(), p_id: b.id });
    else if (b.accion === "borrar") {
      const url = await rpc<string | null>("eventos_admin_media_borrar", { p_key: dbKey(), p_id: b.id });
      if (url) await del(url).catch(() => {});
    } else return NextResponse.json({ error: "Acción inválida" }, { status: 400 });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "No se pudo guardar. Probá de nuevo." }, { status: 500 });
  }
}
