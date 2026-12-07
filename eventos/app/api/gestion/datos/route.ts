import { NextResponse } from "next/server";
import { isAdmin, dbKey } from "@/lib/auth";
import { rpc, type Inscripcion } from "@/lib/db";

const no = () => NextResponse.json({ error: "No autorizado" }, { status: 401 });

export async function GET(req: Request) {
  if (!(await isAdmin())) return no();
  const evento = new URL(req.url).searchParams.get("evento") ?? "";
  const rows = await rpc<Inscripcion[]>("eventos_admin_lista", { p_key: dbKey(), p_evento: evento });
  return NextResponse.json(rows, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(req: Request) {
  if (!(await isAdmin())) return no();
  const b = await req.json().catch(() => ({}));
  try {
    if (b.accion === "estado" && ["debe", "sena", "pago"].includes(b.estado)) {
      const monto = b.estado === "sena" && Number.isFinite(Number(b.monto)) ? Math.max(0, Math.trunc(Number(b.monto))) : null;
      await rpc("eventos_admin_estado", { p_key: dbKey(), p_id: b.id, p_estado: b.estado, p_monto: monto });
    } else if (b.accion === "agregar") {
      const nombre = String(b.nombre ?? "").trim().slice(0, 120);
      const telefono = String(b.telefono ?? "").trim().slice(0, 40);
      const edad = Math.trunc(Number(b.edad));
      if (nombre.length < 2 || telefono.length < 6 || !(edad > 0)) return NextResponse.json({ error: "Completá nombre, teléfono y edad." }, { status: 400 });
      await rpc("eventos_admin_agregar", { p_key: dbKey(), p_evento: String(b.evento ?? ""), p_nombre: nombre, p_telefono: telefono, p_edad: edad });
    } else if (b.accion === "borrar") {
      await rpc("eventos_admin_borrar", { p_key: dbKey(), p_id: b.id });
    } else {
      return NextResponse.json({ error: "Acción inválida" }, { status: 400 });
    }
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "No se pudo guardar. Probá de nuevo." }, { status: 500 });
  }
}
