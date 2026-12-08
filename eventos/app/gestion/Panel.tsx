"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Logo, WhatsApp, Plus, Search, Trash } from "../icons";
import { fecha, money, wa } from "@/lib/fmt";
import EventForm, { type EventoAdmin } from "./EventForm";

type Estado = "debe" | "sena" | "pago";
type Row = { id: string; nombre: string; telefono: string; edad: number; emergencia: string | null; adulta_nombre: string | null; adulta_telefono: string | null; estado: Estado; monto_sena: number | null; origen: string; creado: string };

const FILTERS: [Estado | "todas", string][] = [["todas", "Todas"], ["debe", "No pagaron"], ["sena", "Seña"], ["pago", "Pagaron"]];

function Lista({ ev, onChange }: { ev: EventoAdmin; onChange: () => void }) {
  const PRICE = ev.precio;
  const [rows, setRows] = useState<Row[] | null>(null);
  const [err, setErr] = useState("");
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<Estado | "todas">("todas");
  const [add, setAdd] = useState({ nombre: "", telefono: "", edad: "" });
  const [open, setOpen] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await fetch("/api/gestion/datos?evento=" + encodeURIComponent(ev.id), { cache: "no-store" });
    if (res.status === 401) { location.reload(); return; }
    if (!res.ok) { setErr("No se pudieron cargar los datos."); return; }
    setRows(await res.json()); setErr("");
  }, [ev.id]);
  useEffect(() => { load(); const t = setInterval(load, 30000); return () => clearInterval(t); }, [load]);

  async function post(body: object) {
    const res = await fetch("/api/gestion/datos", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    if (!res.ok) { const d = await res.json().catch(() => ({})); setErr(d.error || "No se pudo guardar."); }
    await load(); onChange();
  }
  function setEstado(r: Row, estado: Estado, monto?: number | null) {
    setRows((rs) => rs && rs.map((x) => (x.id === r.id ? { ...x, estado, monto_sena: estado === "sena" ? monto ?? x.monto_sena : null } : x)));
    post({ accion: "estado", id: r.id, estado, monto: monto ?? r.monto_sena });
  }
  async function addRow(e: React.FormEvent) {
    e.preventDefault();
    if (!add.nombre.trim() || !add.telefono.trim() || !add.edad) return;
    await post({ accion: "agregar", evento: ev.id, ...add });
    setAdd({ nombre: "", telefono: "", edad: "" });
  }
  function remove(r: Row) {
    if (!confirm(`¿Borrar a ${r.nombre} de la lista?`)) return;
    setRows((rs) => rs && rs.filter((x) => x.id !== r.id));
    post({ accion: "borrar", id: r.id });
  }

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
    <>
        <section aria-label="Resumen" className="counters">
          <div className="counter"><div className="l">Inscriptas</div><div className="d v">{rows ? all.length : "–"}</div></div>
          <div className="counter"><div className="l"><span className="sw" style={{ background: "var(--green)" }} />Pagaron todo</div><div className="d v">{stats.pago}</div></div>
          <div className="counter"><div className="l"><span className="sw" style={{ background: "var(--orange)" }} />Seña</div><div className="d v">{stats.sena}</div></div>
          <div className="counter"><div className="l"><span className="sw" style={{ border: "1.5px solid var(--ink)" }} />No pagaron</div><div className="d v">{stats.debe}</div></div>
          {ev.cupo ? <div className="counter"><div className="l">Lugares libres</div><div className="d v">{rows ? Math.max(0, ev.cupo - all.length) : "–"}<span className="s" style={{ fontSize: ".45em", color: "var(--muted)" }}> de {ev.cupo}</span></div></div> : null}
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
    </>
  );
}

export default function Panel() {
  const [evs, setEvs] = useState<EventoAdmin[] | null>(null);
  const [sel, setSel] = useState<string | null>(null);
  const [mode, setMode] = useState<"ver" | "editar" | "nuevo">("ver");
  const [err, setErr] = useState("");

  const loadEvs = useCallback(async () => {
    const res = await fetch("/api/gestion/eventos", { cache: "no-store" });
    if (res.status === 401) { location.reload(); return; }
    if (!res.ok) { setErr("No se pudieron cargar los eventos."); return; }
    const list: EventoAdmin[] = await res.json();
    setEvs(list); setErr("");
    setSel((cur) => {
      if (cur && list.some((e) => e.id === cur)) return cur;
      const hoy = new Date().toISOString().slice(0, 10);
      const next = [...list].filter((e) => e.fecha >= hoy).sort((a, b) => a.fecha.localeCompare(b.fecha))[0];
      return (next ?? list[0])?.id ?? null;
    });
  }, []);
  useEffect(() => { loadEvs(); }, [loadEvs]);
  async function logout() { await fetch("/api/gestion/logout", { method: "POST" }); location.reload(); }

  const ev = evs?.find((e) => e.id === sel) ?? null;
  const sorted = [...(evs ?? [])].sort((a, b) => b.fecha.localeCompare(a.fecha));

  return (
    <div style={{ minHeight: "100dvh" }}>
      <header style={{ background: "var(--ink)", color: "var(--paper)" }}>
        <div style={{ maxWidth: 1240, margin: "0 auto", padding: "16px clamp(16px,3vw,40px)", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}><Logo dark /><span className="d" style={{ fontWeight: 800, fontSize: 18 }}>Or Meir</span><span style={{ fontSize: 15, color: "rgba(239,237,232,.7)" }}>Gestión</span></div>
          <div style={{ display: "flex", gap: 18, alignItems: "center", fontSize: 14 }}>
            <a href="/" style={{ color: "rgba(239,237,232,.8)" }}>Ver sitio</a>
            <button className="btn" onClick={logout} style={{ background: "none", color: "rgba(239,237,232,.8)", padding: 0, fontSize: 14 }}>Salir</button>
          </div>
        </div>
      </header>

      <main style={{ maxWidth: 1240, margin: "0 auto", padding: "clamp(20px,3.4vw,44px) clamp(16px,3vw,40px) 64px", display: "flex", flexDirection: "column", gap: 28 }}>
        <nav aria-label="Eventos" className="ev-tabs">
          {sorted.map((e) => {
            const f = fecha(e.fecha);
            return (
              <button key={e.id} className="chip ev-tab" aria-pressed={mode !== "nuevo" && sel === e.id} onClick={() => { setSel(e.id); setMode("ver"); }}>
                <b>{e.titulo}</b><span>{f.dia} {f.mes.slice(0, 3)} · {e.inscriptas}{e.pendientes > 0 ? ` · ${e.pendientes} fotos nuevas` : ""}</span>
              </button>
            );
          })}
          <button className="chip ev-tab" aria-pressed={mode === "nuevo"} onClick={() => setMode("nuevo")}><Plus />Nuevo evento</button>
        </nav>

        {err && <div className="note" style={{ background: "#FFE1D6" }} role="alert">{err}</div>}
        {!evs && !err && <p style={{ color: "var(--muted)" }}>Cargando…</p>}

        {mode === "nuevo" && (
          <EventForm key="nuevo" base={evs?.[0]} onCancel={() => setMode("ver")} onSaved={async (id) => { await loadEvs(); setSel(id); setMode("ver"); }} />
        )}
        {mode === "editar" && ev && (
          <EventForm key={ev.id} ev={ev} onCancel={() => setMode("ver")} onSaved={async () => { await loadEvs(); setMode("ver"); }} />
        )}

        {mode === "ver" && ev && (() => {
          const f = fecha(ev.fecha);
          const stats: [string, string][] = [...ev.horario.map((p) => [p.texto, p.hora] as [string, string]), ...(ev.precio > 0 ? [["Entrada", money(ev.precio)] as [string, string]] : [])];
          return (
            <>
              <section aria-label="Evento" style={{ background: "var(--green)", color: "var(--paper)", borderRadius: 32, display: "flex", flexWrap: "wrap", overflow: "hidden" }}>
                <div style={{ flex: "1 1 320px", padding: "clamp(24px,3vw,36px)", display: "flex", gap: 24, alignItems: "center", borderRight: "1.5px dashed rgba(239,237,232,.25)" }}>
                  <div style={{ lineHeight: 0.85, textAlign: "center" }}><div className="d" style={{ fontSize: 84, fontWeight: 800 }}>{f.dia}</div><div style={{ fontSize: 12, letterSpacing: ".16em", marginTop: 8, textTransform: "uppercase" }}>{f.semana.slice(0, 3)} · {f.mes.slice(0, 3)}</div></div>
                  <div style={{ minWidth: 0 }}>
                    <div className="d" style={{ fontSize: "clamp(26px,7.5vw,40px)", fontWeight: 800, lineHeight: 1, overflowWrap: "break-word" }}>{ev.titulo}</div>
                    {ev.lugar && <div className="s" style={{ fontSize: 24, color: "rgba(239,237,232,.85)" }}>{ev.lugar}</div>}
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 12 }}>
                      <span className="tag">{ev.publicado ? "Publicado" : "Oculto"}</span>
                      <span className="tag">{ev.abierto ? "Inscripción abierta" : "Inscripción cerrada"}</span>
                    </div>
                  </div>
                </div>
                <div style={{ flex: "1.4 1 420px", padding: "clamp(24px,3vw,36px)", display: "flex", flexDirection: "column", gap: 20, justifyContent: "center" }}>
                  {stats.length > 0 && (
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 28 }}>
                      {stats.map(([l, v], i) => <div key={i}><div className="eyebrow" style={{ fontSize: 11, color: "var(--mint)" }}>{l}</div><div className="d" style={{ fontSize: 30, fontWeight: 700 }}>{v}</div></div>)}
                    </div>
                  )}
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
                    <button className="btn btn-line-light" onClick={() => setMode("editar")} style={{ height: 44, padding: "0 20px", fontSize: 15 }}>Editar evento</button>
                    {ev.publicado && <a className="btn btn-line-light" href={`/e/${ev.id}`} target="_blank" rel="noreferrer" style={{ height: 44, padding: "0 20px", fontSize: 15 }}>Ver en el sitio</a>}
                  </div>
                </div>
              </section>
              <Lista key={ev.id} ev={ev} onChange={loadEvs} />
              <Media key={"m" + ev.id} ev={ev} onChange={loadEvs} />
            </>
          );
        })()}
      </main>
    </div>
  );
}

type MediaItem = { id: string; nombre: string; tipo: "foto" | "video"; estado: "pendiente" | "aprobada"; tamano: number; src: string };

function Media({ ev, onChange }: { ev: EventoAdmin; onChange: () => void }) {
  const [items, setItems] = useState<MediaItem[] | null>(null);
  const [ver, setVer] = useState<MediaItem | null>(null);
  const [copiado, setCopiado] = useState(false);
  const load = useCallback(async () => {
    const r = await fetch("/api/gestion/media?evento=" + encodeURIComponent(ev.id), { cache: "no-store" });
    if (r.ok) setItems(await r.json());
  }, [ev.id]);
  useEffect(() => { load(); }, [load]);
  async function act(it: MediaItem, accion: "aprobar" | "borrar") {
    if (accion === "borrar" && !confirm(`¿Borrar ${it.tipo === "video" ? "este video" : "esta foto"}?`)) return;
    setItems((xs) => xs && (accion === "borrar" ? xs.filter((x) => x.id !== it.id) : xs.map((x) => (x.id === it.id ? { ...x, estado: "aprobada" } : x))));
    setVer(null);
    await fetch("/api/gestion/media", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ accion, id: it.id }) });
    onChange();
  }
  const link = typeof location !== "undefined" ? `${location.origin}/e/${ev.id}/fotos` : "";
  const pend = (items ?? []).filter((x) => x.estado === "pendiente");
  const ok = (items ?? []).filter((x) => x.estado === "aprobada");
  const grid = (xs: MediaItem[]) => (
    <div className="media-grid">
      {xs.map((it) => (
        <button key={it.id} className="thumb" onClick={() => setVer(it)} aria-label={`${it.tipo === "video" ? "Video" : "Foto"} de ${it.nombre}`}>
          {it.tipo === "video" ? <video src={it.src + "#t=0.1"} preload="metadata" muted playsInline /> : <img src={it.src} alt="" loading="lazy" decoding="async" />}
          <span className="thumb-badge">{it.tipo === "video" ? "Video · " : ""}{it.nombre.split(" ")[0]}</span>
        </button>
      ))}
    </div>
  );
  return (
    <section aria-label="Fotos y videos" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
        <h2 className="d" style={{ margin: 0, fontSize: 36, fontWeight: 800 }}>Fotos y videos</h2>
        {ev.publicado && <button className="chip" onClick={async () => { await navigator.clipboard?.writeText(link); setCopiado(true); }}>{copiado ? "Link copiado" : "Copiar link para las inscriptas"}</button>}
      </div>
      <p style={{ margin: 0, fontSize: 14, color: "var(--muted)" }}>Las inscriptas suben fotos y videos desde la página del evento. Solo las ven las demás inscriptas, y solo después de que las apruebes.</p>
      {!items && <p style={{ color: "var(--muted)" }}>Cargando…</p>}
      {items && items.length === 0 && <div style={{ border: "1.5px dashed rgba(21,22,26,.25)", borderRadius: 28, padding: "36px 24px", textAlign: "center" }}><div className="s" style={{ fontSize: 28 }}>Todavía no subieron nada.</div></div>}
      {pend.length > 0 && <><h3 className="d" style={{ margin: "8px 0 0", fontSize: 22, fontWeight: 800, color: "var(--orange-text)" }}>Para aprobar ({pend.length})</h3>{grid(pend)}</>}
      {ok.length > 0 && <><h3 className="d" style={{ margin: "8px 0 0", fontSize: 22, fontWeight: 800 }}>Aprobadas ({ok.length})</h3>{grid(ok)}</>}
      {ver && (
        <div className="viewer" role="dialog" aria-modal="true" aria-label="Archivo" onClick={() => setVer(null)}>
          <div onClick={(e) => e.stopPropagation()} style={{ display: "flex", flexDirection: "column", gap: 12, alignItems: "center", maxWidth: "100%" }}>
            {ver.tipo === "video" ? <video src={ver.src} controls autoPlay playsInline className="viewer-media" /> : <img src={ver.src} alt={`Foto de ${ver.nombre}`} className="viewer-media" />}
            <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 10, alignItems: "center", color: "var(--paper)", fontSize: 14 }}>
              <span>{ver.nombre}</span>
              {ver.estado === "pendiente" && <button className="btn btn-orange" onClick={() => act(ver, "aprobar")} style={{ height: 44, padding: "0 20px" }}>Aprobar</button>}
              <button className="btn btn-line-light" onClick={() => act(ver, "borrar")} style={{ height: 44, padding: "0 18px" }}><Trash />Borrar</button>
              <button className="btn btn-line-light" onClick={() => setVer(null)} style={{ height: 44, padding: "0 18px" }}>Cerrar</button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
