import { NextResponse } from "next/server";
import { dbKey } from "@/lib/auth";
import { rpc } from "@/lib/db";
import { setParticipante, prefijo } from "@/lib/galeria";

export async function POST(req: Request) {
  const b = await req.json().catch(() => ({}));
  const evento = String(b.evento ?? "").slice(0, 60), telefono = String(b.telefono ?? "").slice(0, 40);
  await new Promise((r) => setTimeout(r, 500)); // slows down guessing
  const rows = await rpc<{ id: string; nombre: string }[]>("eventos_galeria_acceso", { p_key: dbKey(), p_evento: evento, p_telefono: telefono }).catch(() => []);
  if (!rows.length) return NextResponse.json({ error: "No encontramos una inscripción con ese teléfono para este evento." }, { status: 404 });
  await setParticipante(evento, rows[0].id);
  return NextResponse.json({ ok: true, carpeta: prefijo(evento, rows[0].id) });
}
