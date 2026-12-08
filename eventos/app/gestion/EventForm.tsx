"use client";
import { useState } from "react";
import { Plus, Trash } from "../icons";

export type EventoAdmin = {
  id: string; titulo: string; lugar: string | null; fecha: string; horario: { hora: string; texto: string }[];
  precio: number; edad_min: number; cupo: number | null; cupos_limitados: boolean; nota: string | null;
  telefono: string | null; whatsapp_nombre: string | null; whatsapp: string | null;
  publicado: boolean; abierto: boolean; inscriptas: number; pagaron: number; pendientes: number;
};

type Props = { ev?: EventoAdmin; base?: EventoAdmin; onCancel: () => void; onSaved: (id: string) => void };

export default function EventForm({ ev, base, onCancel, onSaved }: Props) {
  // A new event starts empty; only the contact numbers are copied from the last event.
  const [d, setD] = useState(() => ({
    titulo: ev?.titulo ?? "", lugar: ev?.lugar ?? "", fecha: ev?.fecha ?? "",
    horario: ev?.horario.length ? ev.horario : [{ hora: "", texto: "" }],
    precio: ev?.precio ? String(ev.precio) : "", edad_min: ev?.edad_min ? String(ev.edad_min) : "",
    cupo: ev?.cupo ? String(ev.cupo) : "", cupos_limitados: ev?.cupos_limitados ?? false, nota: ev?.nota ?? "",
    telefono: (ev ?? base)?.telefono ?? "", whatsapp_nombre: (ev ?? base)?.whatsapp_nombre ?? "", whatsapp: (ev ?? base)?.whatsapp ?? "",
    publicado: ev?.publicado ?? false, abierto: ev?.abierto ?? true,
  }));
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const set = (k: keyof typeof d) => (e: React.ChangeEvent<HTMLInputElement>) => setD({ ...d, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value });
  const setStop = (i: number, k: "hora" | "texto", v: string) => setD({ ...d, horario: d.horario.map((p, j) => (j === i ? { ...p, [k]: v } : p)) });

  async function save(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr("");
    const res = await fetch("/api/gestion/eventos", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: ev?.id, datos: d }) });
    const out = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) { setErr(out.error || "No se pudo guardar."); return; }
    onSaved(out.id);
  }

  return (
    <form onSubmit={save} className="reg-card" style={{ display: "flex", flexDirection: "column", gap: 20, flex: "none" }}>
      <h2 className="d" style={{ margin: 0, fontSize: 34, fontWeight: 800 }}>{ev ? "Editar evento" : "Nuevo evento"}</h2>
      <div className="grid2">
        <label className="field">Nombre del evento<input className="input" value={d.titulo} onChange={set("titulo")} required maxLength={60} /></label>
        <label className="field">Lugar<input className="input" value={d.lugar} onChange={set("lugar")} maxLength={80} /></label>
        <label className="field">Fecha<input className="input" type="date" value={d.fecha} onChange={set("fecha")} required /></label>
        <label className="field">Precio de la entrada ($)<input className="input" type="number" inputMode="numeric" min={0} value={d.precio} onChange={set("precio")} /></label>
        <label className="field">Edad mínima<input className="input" type="number" inputMode="numeric" min={0} max={99} value={d.edad_min} onChange={set("edad_min")} /></label>
        <label className="field">Cantidad de lugares (vacío = sin límite)<input className="input" type="number" inputMode="numeric" min={0} value={d.cupo} onChange={set("cupo")} /></label>
      </div>

      <fieldset style={{ border: 0, margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: 10 }}>
        <legend className="field" style={{ padding: 0, marginBottom: 8 }}>Horario</legend>
        {d.horario.map((p, i) => (
          <div key={i} style={{ display: "flex", gap: 10, alignItems: "center" }}>
            <label style={{ flex: "1 1 120px", display: "flex" }}><span className="sr">Hora</span><input className="input sm" placeholder="8:15" value={p.hora} onChange={(e) => setStop(i, "hora", e.target.value)} /></label>
            <label style={{ flex: "2 1 180px", display: "flex" }}><span className="sr">Qué pasa</span><input className="input sm" placeholder="Qué pasa" value={p.texto} onChange={(e) => setStop(i, "texto", e.target.value)} /></label>
            <button type="button" className="icon-btn" aria-label="Quitar" onClick={() => setD({ ...d, horario: d.horario.filter((_, j) => j !== i) })}><Trash /></button>
          </div>
        ))}
        {d.horario.length < 8 && <button type="button" className="btn btn-line" onClick={() => setD({ ...d, horario: [...d.horario, { hora: "", texto: "" }] })} style={{ height: 44, padding: "0 18px", alignSelf: "flex-start", fontSize: 14 }}><Plus />Agregar horario</button>}
      </fieldset>

      <label className="field">Nota debajo del precio<input className="input" value={d.nota} onChange={set("nota")} maxLength={200} /></label>
      <div className="grid2">
        <label className="field">Teléfono para inscribirse<input className="input" type="tel" value={d.telefono} onChange={set("telefono")} /></label>
        <label className="field">WhatsApp: nombre<input className="input" value={d.whatsapp_nombre} onChange={set("whatsapp_nombre")} /></label>
        <label className="field">WhatsApp: número<input className="input" type="tel" value={d.whatsapp} onChange={set("whatsapp")} /></label>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        {([["cupos_limitados", "Mostrar “Cupos limitados” en el sitio"], ["abierto", "Inscripción abierta"], ["publicado", "Publicado (se ve en el sitio)"]] as const).map(([k, label]) => (
          <label key={k} style={{ display: "flex", gap: 12, alignItems: "center", fontSize: 16, cursor: "pointer" }}>
            <input type="checkbox" checked={d[k]} onChange={set(k)} style={{ width: 22, height: 22, margin: 0, accentColor: "#15161A" }} />{label}
          </label>
        ))}
      </div>

      {err && <div className="note" style={{ background: "#FFE1D6" }} role="alert">{err}</div>}
      <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
        <button className="btn btn-orange" disabled={busy || d.titulo.trim().length < 2 || !d.fecha} style={{ height: 56, padding: "0 28px", fontSize: 17 }}>{busy ? "Guardando…" : "Guardar"}</button>
        <button type="button" className="btn btn-line" onClick={onCancel} style={{ height: 56, padding: "0 24px" }}>Cancelar</button>
      </div>
    </form>
  );
}
