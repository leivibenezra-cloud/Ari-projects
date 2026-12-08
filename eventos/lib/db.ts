import "server-only";

const URL = process.env.SUPABASE_URL!;
const KEY = process.env.SUPABASE_KEY!;

export class DbError extends Error {
  constructor(message: string, public status: number) { super(message); }
}

/** Calls a Postgres function through Supabase's REST API. Server only. */
export async function rpc<T>(fn: string, args: Record<string, unknown>): Promise<T> {
  const res = await fetch(`${URL}/rest/v1/rpc/${fn}`, {
    method: "POST",
    headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify(args),
    cache: "no-store",
  });
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  if (!res.ok) throw new DbError(data?.message ?? "Error", res.status);
  return data as T;
}

export type Inscripcion = {
  id: string;
  nombre: string;
  telefono: string;
  edad: number;
  emergencia: string | null;
  adulta_nombre: string | null;
  adulta_telefono: string | null;
  estado: "debe" | "sena" | "pago";
  monto_sena: number | null;
  origen: "sitio" | "gestion";
  creado: string;
};

export type Parada = { hora: string; texto: string };

/** What the public site may see of an event. */
export type EventoPublico = {
  id: string;
  titulo: string;
  lugar: string | null;
  fecha: string; // YYYY-MM-DD
  horario: Parada[];
  precio: number;
  edad_min: number;
  cupos_limitados: boolean;
  nota: string | null;
  telefono: string | null;
  whatsapp_nombre: string | null;
  whatsapp: string | null;
  abierto: boolean;
  lleno: boolean;
};

export async function eventosPublicos() {
  return rpc<EventoPublico[]>("eventos_publicos", {});
}
