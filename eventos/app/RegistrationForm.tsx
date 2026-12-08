"use client";
import { useState } from "react";
import { Check, WhatsApp } from "./icons";

type Form = { nombre: string; telefono: string; edad: string; emergencia: string; adultaNombre: string; adultaTelefono: string; acepto: boolean; website: string };
const EMPTY: Form = { nombre: "", telefono: "", edad: "", emergencia: "", adultaNombre: "", adultaTelefono: "", acepto: false, website: "" };

export type EventoForm = { id: string; titulo: string; edadMin: number; cuando: string; whatsappNombre: string | null; waLink: string | null };

export default function RegistrationForm({ evento }: { evento: EventoForm }) {
  const [f, setF] = useState<Form>(EMPTY);
  const [state, setState] = useState<"idle" | "sending" | "done">("idle");
  const [error, setError] = useState("");
  const [doneName, setDoneName] = useState("");

  const edad = parseInt(f.edad, 10);
  const young = !isNaN(edad) && edad < Math.max(evento.edadMin, 1);
  const minor = !isNaN(edad) && !young && edad < 18;
  const ready = f.nombre.trim().length >= 2 && f.telefono.trim().length >= 6 && !isNaN(edad) && !young && f.emergencia.trim() && f.acepto
    && (!minor || (f.adultaNombre.trim() && f.adultaTelefono.trim()));
  const set = (k: keyof Form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setF({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!ready || state === "sending") return;
    setState("sending"); setError("");
    try {
      const res = await fetch("/api/inscribir", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...f, evento: evento.id }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Error");
      setDoneName(f.nombre.trim().split(" ")[0]);
      setState("done"); setF(EMPTY);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No pudimos guardar la inscripción.");
      setState("idle");
    }
  }

  if (state === "done") {
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 20, alignItems: "flex-start" }} role="status">
        <span style={{ width: 64, height: 64, borderRadius: 22, background: "var(--green)", display: "inline-flex", alignItems: "center", justifyContent: "center" }}><Check /></span>
        <h3 className="d" style={{ margin: 0, fontSize: 44, fontWeight: 800, lineHeight: 1 }}>¡Listo, {doneName}!</h3>
        <p style={{ margin: 0, fontSize: 18, lineHeight: 1.5 }}>Quedaste inscripta a {evento.titulo}. {evento.cuando}.</p>
        {evento.waLink && <a className="btn btn-line" href={evento.waLink} style={{ height: 52, padding: "0 22px" }}><WhatsApp size={18} />Para el pago, escribile a {evento.whatsappNombre || "la organización"}</a>}
        <button className="btn" type="button" onClick={() => setState("idle")} style={{ background: "none", padding: 0, textDecoration: "underline", fontSize: 15, color: "var(--muted)" }}>Inscribir a otra persona</button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} style={{ display: "flex", flexDirection: "column", gap: 20 }} noValidate>
      <label className="field">Nombre y apellido<input className="input" autoComplete="name" value={f.nombre} onChange={set("nombre")} required /></label>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 16 }}>
        <label className="field" style={{ flex: "2 1 200px" }}>Teléfono<input className="input" type="tel" inputMode="tel" autoComplete="tel" value={f.telefono} onChange={set("telefono")} required /></label>
        <label className="field" style={{ flex: "1 1 100px" }}>Edad<input className="input" type="number" inputMode="numeric" min={1} max={120} value={f.edad} onChange={set("edad")} required /></label>
      </div>
      {young && <div className="note" style={{ background: "#FFE1D6" }} role="alert">{evento.titulo} es desde {evento.edadMin} años.</div>}
      {minor && (
        <fieldset style={{ border: 0, margin: 0, display: "flex", flexDirection: "column", gap: 16, padding: 20, borderRadius: 20, background: "var(--sky)" }}>
          <legend style={{ float: "left", padding: 0, fontSize: 15, fontWeight: 600 }}>Menores, con una adulta responsable</legend>
          <label className="field">Nombre de la adulta responsable<input className="input" value={f.adultaNombre} onChange={set("adultaNombre")} /></label>
          <label className="field">Teléfono de la adulta responsable<input className="input" type="tel" inputMode="tel" value={f.adultaTelefono} onChange={set("adultaTelefono")} /></label>
        </fieldset>
      )}
      <label className="field">Contacto de emergencia (nombre y teléfono)<input className="input" value={f.emergencia} onChange={set("emergencia")} required /></label>
      <label className="sr" aria-hidden="true">No completar<input tabIndex={-1} autoComplete="off" value={f.website} onChange={set("website")} /></label>
      <label style={{ display: "flex", gap: 14, alignItems: "flex-start", fontSize: 15, lineHeight: 1.45, cursor: "pointer" }}>
        <input type="checkbox" checked={f.acepto} onChange={set("acepto")} style={{ width: 24, height: 24, margin: 0, accentColor: "#15161A", flex: "0 0 auto" }} />
        <span>Entiendo que es solo para mujeres y con recato.</span>
      </label>
      {error && <div className="note" style={{ background: "#FFE1D6" }} role="alert">{error}</div>}
      <button className="btn btn-orange" type="submit" disabled={!ready || state === "sending"} style={{ height: 60, fontSize: 18 }}>
        {state === "sending" ? "Enviando…" : "Confirmar inscripción"}
      </button>
    </form>
  );
}
