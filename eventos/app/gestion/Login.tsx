"use client";
import { useState } from "react";
import { Logo } from "../icons";

export default function Login() {
  const [pw, setPw] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  async function go(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr("");
    const res = await fetch("/api/gestion/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password: pw }) });
    if (res.ok) location.reload(); else { setErr("Contraseña incorrecta"); setBusy(false); }
  }
  return (
    <main style={{ minHeight: "100dvh", display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
      <form onSubmit={go} style={{ width: "100%", maxWidth: 420, background: "var(--ink)", color: "var(--paper)", borderRadius: 32, padding: 32, display: "flex", flexDirection: "column", gap: 22 }}>
        <Logo dark />
        <h1 className="d" style={{ margin: 0, fontSize: 44, fontWeight: 800, lineHeight: 0.95 }}>Gestión<br /><span className="s" style={{ color: "var(--orange-soft)" }}>Or Meir</span></h1>
        <label className="field" style={{ color: "var(--paper)" }}>Contraseña
          <input className="input" type="password" autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} style={{ color: "var(--ink)" }} />
        </label>
        {err && <div className="note" style={{ background: "#FFE1D6", color: "var(--ink)" }} role="alert">{err}</div>}
        <button className="btn btn-orange" disabled={!pw || busy} style={{ height: 56, fontSize: 17 }}>{busy ? "Entrando…" : "Entrar"}</button>
      </form>
    </main>
  );
}
