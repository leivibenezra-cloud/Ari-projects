import { NextResponse } from "next/server";
import { isAdmin, dbKey } from "@/lib/auth";
import { rpc, DbError } from "@/lib/db";

const no = () => NextResponse.json({ error: "No autorizado" }, { status: 401 });
const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const int = (v: unknown) => { const n = Math.trunc(Number(v)); return Number.isFinite(n) && n > 0 ? n : 0; };

export async function GET() {
  if (!(await isAdmin())) return no();
  const rows = await rpc("eventos_admin_eventos", { p_key: dbKey() });
  return NextResponse.json(rows, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(req: Request) {
  if (!(await isAdmin())) return no();
  const b = await req.json().catch(() => ({}));
  const d = b.datos ?? {};
  const datos = {
    titulo: str(d.titulo, 60),
    lugar: str(d.lugar, 80),
    fecha: str(d.fecha, 10),
    horario: (Array.isArray(d.horario) ? d.horario : [])
      .map((p: { hora?: unknown; texto?: unknown }) => ({ hora: str(p?.hora, 20), texto: str(p?.texto, 60) }))
      .filter((p: { hora: string; texto: string }) => p.hora || p.texto).slice(0, 8),
    precio: int(d.precio),
    edad_min: Math.min(int(d.edad_min), 99),
    cupo: int(d.cupo),
    cupos_limitados: d.cupos_limitados === true,
    nota: str(d.nota, 200),
    telefono: str(d.telefono, 40),
    whatsapp_nombre: str(d.whatsapp_nombre, 40),
    whatsapp: str(d.whatsapp, 40),
    publicado: d.publicado === true,
    abierto: d.abierto !== false,
  };
  if (datos.titulo.length < 2 || !/^\d{4}-\d{2}-\d{2}$/.test(datos.fecha)) {
    return NextResponse.json({ error: "Falta el nombre o la fecha del evento." }, { status: 400 });
  }
  try {
    const id = await rpc<string>("eventos_admin_guardar", { p_key: dbKey(), p_id: str(b.id, 60), p_nuevo: !b.id, p_datos: datos });
    return NextResponse.json({ ok: true, id });
  } catch (e) {
    const msg = e instanceof DbError && e.status < 500 ? e.message : "No se pudo guardar. Probá de nuevo.";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
