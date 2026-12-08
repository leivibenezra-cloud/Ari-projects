import { NextResponse } from "next/server";
import { rpc, DbError } from "@/lib/db";

const s = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Datos inválidos" }, { status: 400 }); }
  if (s(body.website, 50)) return NextResponse.json({ ok: true }); // honeypot
  const edad = Number(body.edad);
  const args = {
    p_evento: s(body.evento, 60),
    p_nombre: s(body.nombre, 120),
    p_telefono: s(body.telefono, 40),
    p_edad: Number.isFinite(edad) ? Math.trunc(edad) : null,
    p_emergencia: s(body.emergencia, 160),
    p_adulta_nombre: s(body.adultaNombre, 120) || null,
    p_adulta_telefono: s(body.adultaTelefono, 40) || null,
  };
  if (args.p_nombre.length < 2 || args.p_telefono.length < 6 || !args.p_edad || !args.p_emergencia || body.acepto !== true) {
    return NextResponse.json({ error: "Completá todos los datos." }, { status: 400 });
  }
  try {
    await rpc("eventos_inscribir", args);
    return NextResponse.json({ ok: true });
  } catch (e) {
    const msg = e instanceof DbError && e.status < 500 ? e.message : "No pudimos guardar la inscripción. Probá de nuevo.";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
