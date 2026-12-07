"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Logo, WhatsApp, Plus, Search, Trash } from "../icons";

type Estado = "debe" | "sena" | "pago";
type Row = { id: string; nombre: string; telefono: string; edad: number; emergencia: string | null; adulta_nombre: string | null; adulta_telefono: string | null; estado: Estado; monto_sena: number | null; origen: string; creado: string };

const PRICE = 65000;
const money = (n: number) => "$" + Math.max(0, n).toLocaleString("es-AR");
const wa = (phone: string) => {
  let d = phone.replace(/\D/g, "");
  if (d.startsWith("54")) d = d.slice(2);
  if (d.startsWith("0")) d = d.slice(1);
  if (d.startsWith("9")) d = d.slice(1);
  return "https://wa.me/549" + d;
};
const FILTERS: [Estado | "todas", string][] = [["todas", "Todas"], ["debe", "No pagaron"], ["sena", "Seña"], ["pago", "Pagaron"]];

export default function Panel() {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [err, setErr] = useState("");
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<Estado | "todas">("todas");
  const [add, setAdd] = useState({ nombre: "", telefono: "", edad: "" });
  const [open, setOpen] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await fetch("/api/gestion/datos", { cache: "no-store" });
    if (res.status === 401) { location.reload(); return; }
    if (!res.ok) { setErr("No se pudieron cargar los datos."); return; }
    setRows(await res.json()); setErr("");
  }, []);
  useEffect(() => { load(); const t = setInterval(load, 30000); return () => clearInterval(t); }, [load]);

  async function post(body: object) {
    const res = await fetch("/api/gestion/datos", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    if (!res.ok) { const d = await res.json().catch(() => ({})); setErr(d.error || "No se pudo guardar."); }
    await load();
  }
  function setEstado(r: Row, estado: Estado, monto?: number | null) {
    setRows((rs) => rs && rs.map((x) => (x.id === r.id ? { ...x, estado, monto_sena: estado === "sena" ? monto ?? x.monto_sena : null } : x)));
    post({ accion: "estado", id: r.id, estado, monto: monto ?? r.monto_sena });
  }
  async function addRow(e: React.FormEvent) {
    e.preventDefault();
    if (!add.nombre.trim() || !add.telefono.trim() || !add.edad) return;
    await post({ accion: "agregar", ...add });
    setAdd({ nombre: "", telefono: "", edad: "" });
  }
  function remove(r: Row) {
    if (!confirm(`¿Borrar a ${r.nombre} de la lista?`)) return;
    setRows((rs) => rs && rs.filter((x) => x.id !== r.id));
    post({ accion: "borrar", id: r.id });
  }
  async function logout() { await fetch("/api/gestion/logout", { method: "POST" }); location.reload(); }

  const all = rows ?? [];
  const stats = useMemo(() => {
    const pago = all.filter((r) => r.estado === "pago").length;
    const sena = all.filter((r) => r.estado === "sena").length;
    const debe = all.filter((r) => r.estado === "debe").length;
    const got = all.reduce((t, r) => t + (r.estado === "pago" ? PRICE : r.estado === "sena" ? r.monto_sena ?? 0 : 0), 0);
    return { pago, sena, debe, got, missing: all.length * PRICE - got };
  }, [all]);
  const shown = all.filter((r) => (filter === "todas" || r.estado === filter) &&
    (!q.trim() || r.nombre.toLowerCase().includes(q.trim().toLowerCase()) || r.telefono.replace(/\D/g, "").includes(q.replace(/\D/g, "") || "~")));

  return (
    <div style={{ minHeight: "100dvh" }}>
      <header style={{ background: "var(--ink)", color: "var(--paper)" }}>
        <div style={{ maxWidth: 1240, margin: "0 auto", padding: "16px clamp(16px,3vw,40px)", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}><Logo dark /><span style={{ fontSize: 15, color: "rgba(239,237,232,.7)" }}>Gestión</span></div>
          <div style={{ display: "flex", gap: 18, alignItems: "center", fontSize: 14 }}>
            <a href="/" style={{ color: "rgba(239,237,232,.8)" }}>Ver sitio</a>
            <button className="btn" onClick={logout} style={{ background: "none", color: "rgba(239,237,232,.8)", padding: 0, fontSize: 14 }}>Salir</button>
          </div>
        </div>
      </header>

      <main style={{ maxWidth: 1240, margin: "0 auto", padding: "clamp(20px,3.4vw,44px) clamp(16px,3vw,40px) 64px", display: "flex", flexDirection: "column", gap: 28 }}>
        <section aria-label="Salida" style={{ background: "var(--green)", color: "var(--paper)", borderRadius: 32, display: "flex", flexWrap: "wrap", overflow: "hidden" }}>
          <div style={{ flex: "1 1 320px", padding: "clamp(24px,3vw,36px)", display: "flex", gap: 24, alignItems: "center", borderRight: "1.5px dashed rgba(239,237,232,.25)" }}>
            <div style={{ lineHeight: 0.85, textAlign: "center" }}><div className="d" style={{ fontSize: 84, fontWeight: 800 }}>24</div><div style={{ fontSize: 12, letterSpacing: ".16em", marginTop: 8 }}>JUE · DIC</div></div>
            <div><div className="d" style={{ fontSize: 40, fontWeight: 800, lineHeight: 1 }}>AQUAFUN</div><div className="s" style={{ fontSize: 24, color: "rgba(239,237,232,.85)" }}>Parque Acuático Tigre</div></div>
          </div>
          <div style={{ flex: "1.4 1 420px", padding: "clamp(24px,3vw,36px)", display: "flex", flexWrap: "wrap", gap: 28, alignItems: "center" }}>
            {[["Salida", "8:15"], ["Juegos", "9:00–14:00"], ["Regreso", "15:00"], ["Entrada", "$65.000"]].map(([l, v]) => (
              <div key={l}><div className="eyebrow" style={{ fontSize: 11, color: "var(--mint)" }}>{l}</div><div className="d" style={{ fontSize: 30, fontWeight: 700 }}>{v}</div></div>
            ))}
          </div>
        </section>

        <section aria-label="Resumen" className="counters">
          <div className="counter"><div className="l">Inscriptas</div><div className="d v">{rows ? all.length : "–"}</div></div>
          <div className="counter"><div className="l"><span className="sw" style={{ background: "var(--green)" }} />Pagaron todo</div><div className="d v">{stats.pago}</div></div>
          <div className="counter"><div className="l"><span className="sw" style={{ background: "var(--orange)" }} />Seña</div><div className="d v">{stats.sena}</div></div>
          <div className="counter"><div className="l"><span className="sw" style={{ border: "1.5px solid var(--ink)" }} />No pagaron</div><div className="d v">{stats.debe}</div></div>
          <div className="counter"><div className="l">Cobrado / falta</div><div className="d" style={{ fontSize: 34, fontWeight: 800, lineHeight: 1.2, marginTop: 6 }}>{money(stats.got)}</div><div className="d" style={{ fontSize: 22, fontWeight: 700, color: "var(--orange-text)" }}>falta {money(stats.missing)}</div></div>
        </section>

        <section aria-label="Agregar inscripta" style={{ background: "var(--card)", borderRadius: 28, padding: "clamp(20px,2.6vw,28px)", border: "1px solid rgba(21,22,26,.08)" }}>
          <h2 className="d" style={{ margin: "0 0 6px", fontSize: 26, fontWeight: 800 }}>Agregar inscripta</h2>
          <p style={{ margin: "0 0 16px", fontSize: 14, color: "var(--muted)" }}>Para las que se anotan por teléfono.</p>
          <form onSubmit={addRow} style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
            <label style={{ flex: "2 1 220px", display: "flex" }}><span className="sr">Nombre y apellido</span><input className="input sm" placeholder="Nombre y apellido" value={add.nombre} onChange={(e) => setAdd({ ...add, nombre: e.target.value })} /></label>
            <label style={{ flex: "1.4 1 170px", display: "flex" }}><span className="sr">Teléfono</span><input className="input sm" type="tel" inputMode="tel" placeholder="Teléfono" value={add.telefono} onChange={(e) => setAdd({ ...add, telefono: e.target.value })} /></label>
            <label style={{ flex: ".6 1 90px", display: "flex" }}><span className="sr">Edad</span><input className="input sm" type="number" inputMode="numeric" placeholder="Edad" value={add.edad} onChange={(e) => setAdd({ ...add, edad: e.target.value })} /></label>
            <button className="btn btn-dark" style={{ height: 48, padding: "0 24px" }}><Plus />Agregar</button>
          </form>
        </section>

        {err && <div className="note" style={{ background: "#FFE1D6" }} role="alert">{err}</div>}

        <section aria-label="Inscriptas">
          <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 14, marginBottom: 16 }}>
            <h2 className="d" style={{ margin: 0, fontSize: 36, fontWeight: 800 }}>Inscriptas <span className="s" style={{ color: "var(--muted)" }}>({shown.length})</span></h2>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
              <label style={{ display: "flex", alignItems: "center", gap: 8, height: 44, padding: "0 14px", borderRadius: 999, background: "var(--card)", border: "1px solid rgba(21,22,26,.12)" }}>
                <Search /><span className="sr">Buscar</span>
                <input type="search" placeholder="Buscar" value={q} onChange={(e) => setQ(e.target.value)} style={{ border: 0, background: "transparent", outline: "none", width: 140, fontSize: 15 }} />
              </label>
              {FILTERS.map(([id, label]) => <button key={id} className="chip" aria-pressed={filter === id} onClick={() => setFilter(id)}>{label}</button>)}
            </div>
          </div>

          {rows && all.length === 0 && (
            <div style={{ border: "1.5px dashed rgba(21,22,26,.25)", borderRadius: 28, padding: "48px 24px", textAlign: "center" }}>
              <div className="s" style={{ fontSize: 34 }}>Todavía no hay inscriptas.</div>
              <p style={{ margin: "10px 0 0", fontSize: 15, color: "var(--muted)" }}>Cuando alguien se inscriba en el sitio, o la agregues arriba, aparece acá.</p>
            </div>
          )}
          {!rows && !err && <p style={{ color: "var(--muted)" }}>Cargando…</p>}

          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {shown.map((r) => (
              <div key={r.id} className="row">
                <span style={{ width: 12, height: 44, borderRadius: 6, flex: "0 0 auto", background: r.estado === "pago" ? "var(--green)" : r.estado === "sena" ? "var(--orange)" : "transparent", border: r.estado === "debe" ? "1.5px solid var(--ink)" : 0 }} />
                <button onClick={() => setOpen(open === r.id ? null : r.id)} aria-expanded={open === r.id} style={{ flex: "1 1 200px", minWidth: 0, textAlign: "left", background: "none", border: 0, padding: 0, cursor: "pointer" }}>
                  <div style={{ fontSize: 17, fontWeight: 600 }}>{r.nombre}</div>
                  <div style={{ fontSize: 14, color: "var(--muted)" }}>{r.telefono} · {r.edad} años{r.edad < 18 ? " · con adulta responsable" : ""}{r.origen === "gestion" ? " · por teléfono" : ""}</div>
                </button>
                <div className="seg" role="group" aria-label={`Pago de ${r.nombre}`}>
                  <button onClick={() => setEstado(r, "debe")} style={r.estado === "debe" ? { background: "var(--ink)", color: "var(--paper)" } : undefined}>No pagó</button>
                  <button onClick={() => setEstado(r, "sena")} style={r.estado === "sena" ? { background: "var(--orange)" } : undefined}>Seña</button>
                  <button onClick={() => setEstado(r, "pago")} style={r.estado === "pago" ? { background: "var(--green)", color: "var(--paper)" } : undefined}>Pagó</button>
                </div>
                {r.estado === "sena" && (
                  <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 14 }}>$<span className="sr">Monto de la seña</span>
                    <input className="input sm" type="number" inputMode="numeric" placeholder="Monto" defaultValue={r.monto_sena ?? ""} style={{ width: 120, height: 44 }}
                      onBlur={(e) => { const v = parseInt(e.target.value, 10); if ((isNaN(v) ? null : v) !== r.monto_sena) setEstado(r, "sena", isNaN(v) ? null : v); }} />
                  </label>
                )}
                <a className="icon-btn" href={wa(r.telefono)} target="_blank" rel="noreferrer" aria-label={`WhatsApp a ${r.nombre}`}><WhatsApp size={18} /></a>
                {open === r.id && (
                  <div style={{ flexBasis: "100%", display: "flex", flexWrap: "wrap", gap: "8px 28px", alignItems: "center", paddingTop: 10, borderTop: "1px solid rgba(21,22,26,.1)", fontSize: 14 }}>
                    <span><b>Emergencia:</b> {r.emergencia || "—"}</span>
                    {r.adulta_nombre && <span><b>Adulta responsable:</b> {r.adulta_nombre} · {r.adulta_telefono}</span>}
                    <span style={{ color: "var(--muted)" }}>Inscripta el {new Date(r.creado).toLocaleDateString("es-AR")}</span>
                    <button className="btn" onClick={() => remove(r)} style={{ marginLeft: "auto", background: "none", color: "var(--orange-text)", padding: "8px 0", fontSize: 14 }}><Trash />Borrar</button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
