"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { upload } from "@vercel/blob/client";
import { Plus, Trash } from "../../../icons";

type Item = { id: string; nombre: string; tipo: "foto" | "video"; estado: "pendiente" | "aprobada"; propia: boolean; src: string };
type Job = { name: string; pct: number; error?: string };

/** Photos are shrunk to 2048 px JPEG before upload (saves space and data). */
async function achicar(f: File): Promise<File> {
  try {
    const bmp = await createImageBitmap(f);
    const k = Math.min(1, 2048 / Math.max(bmp.width, bmp.height));
    const c = document.createElement("canvas");
    c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
    const blob = await new Promise<Blob | null>((r) => c.toBlob(r, "image/jpeg", 0.85));
    return blob ? new File([blob], "foto.jpg", { type: "image/jpeg" }) : f;
  } catch { return f; }
}
function duracion(f: File): Promise<number> {
  return new Promise((res) => {
    const v = document.createElement("video");
    v.preload = "metadata"; v.src = URL.createObjectURL(f);
    v.onloadedmetadata = () => { URL.revokeObjectURL(v.src); res(v.duration); };
    v.onerror = () => res(0);
  });
}

export default function Galeria({ evento, carpeta: inicial }: { evento: string; carpeta: string | null }) {
  const [carpeta, setCarpeta] = useState(inicial);
  const ok = !!carpeta;
  const [tel, setTel] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [items, setItems] = useState<Item[] | null>(null);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [ver, setVer] = useState<Item | null>(null);
  const input = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    const r = await fetch("/api/galeria/archivos?evento=" + encodeURIComponent(evento), { cache: "no-store" });
    if (r.status === 401) { setCarpeta(null); return; }
    if (r.ok) setItems(await r.json());
  }, [evento]);
  useEffect(() => { if (ok) load(); }, [ok, load]);

  async function entrar(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr("");
    const r = await fetch("/api/galeria/acceso", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ evento, telefono: tel }) });
    const d = await r.json().catch(() => ({}));
    setBusy(false);
    if (r.ok) setCarpeta(d.carpeta); else setErr(d.error || "No se pudo entrar.");
  }

  async function subir(files: FileList | null) {
    if (!files?.length) return;
    const list = Array.from(files).slice(0, 20);
    setJobs(list.map((f) => ({ name: f.name, pct: 0 })));
    const upd = (i: number, j: Partial<Job>) => setJobs((js) => js.map((x, k) => (k === i ? { ...x, ...j } : x)));
    for (let i = 0; i < list.length; i++) {
      let f = list[i];
      try {
        if (f.type.startsWith("video/")) {
          if ((await duracion(f)) > 65) { upd(i, { error: "El video dura más de 1 minuto." }); continue; }
        } else if (f.type.startsWith("image/")) {
          f = await achicar(f);
        } else { upd(i, { error: "Solo fotos o videos." }); continue; }
        const ext = f.type === "image/jpeg" ? "jpg" : (f.name.split(".").pop() || "bin").toLowerCase();
        const b = await upload(`${carpeta}archivo.${ext}`, f, {
          access: "private", handleUploadUrl: "/api/galeria/subir", clientPayload: evento, contentType: f.type,
          multipart: f.size > 8 * 1024 * 1024, onUploadProgress: (p) => upd(i, { pct: p.percentage }),
        });
        const r = await fetch("/api/galeria/archivos", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ evento, pathname: b.pathname }) });
        if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || "No se pudo guardar.");
        upd(i, { pct: 100 });
      } catch (e) {
        upd(i, { error: e instanceof Error && e.message.length < 90 ? e.message : "No se pudo subir." });
      }
    }
    await load();
    setJobs((js) => js.filter((j) => j.error));
  }

  async function borrar(it: Item) {
    if (!confirm("¿Borrar este archivo?")) return;
    setItems((xs) => xs && xs.filter((x) => x.id !== it.id)); setVer(null);
    await fetch("/api/galeria/archivos", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ evento, accion: "borrar", id: it.id }) });
  }

  if (!ok) {
    return (
      <form onSubmit={entrar} className="reg-card" style={{ flex: "none", marginTop: 40, maxWidth: 520, display: "flex", flexDirection: "column", gap: 18 }}>
        <p style={{ margin: 0, fontSize: 17, lineHeight: 1.5 }}>Solo para las inscriptas. Entrá con el teléfono con el que te inscribiste.</p>
        <label className="field">Teléfono<input className="input" type="tel" inputMode="tel" autoComplete="tel" value={tel} onChange={(e) => setTel(e.target.value)} /></label>
        {err && <div className="note" style={{ background: "#FFE1D6" }} role="alert">{err}</div>}
        <button className="btn btn-orange" disabled={busy || tel.replace(/\D/g, "").length < 8} style={{ height: 58, fontSize: 18 }}>{busy ? "Entrando…" : "Entrar"}</button>
      </form>
    );
  }

  const aprobadas = (items ?? []).filter((x) => x.estado === "aprobada");
  const mias = (items ?? []).filter((x) => x.propia && x.estado === "pendiente");
  const subiendo = jobs.some((j) => !j.error && j.pct < 100);

  return (
    <div style={{ marginTop: 40, display: "flex", flexDirection: "column", gap: 32 }}>
      <div className="reg-card" style={{ flex: "none", display: "flex", flexDirection: "column", gap: 14, alignItems: "flex-start" }}>
        <h2 className="d" style={{ margin: 0, fontSize: 30, fontWeight: 800 }}>Compartí tus fotos y videos</h2>
        <p style={{ margin: 0, fontSize: 15, lineHeight: 1.5, color: "var(--muted)" }}>Videos de hasta 1 minuto. Solo fotos con recato, de mujeres que estén de acuerdo. Las ve el resto de las inscriptas después de que la organización las aprueba.</p>
        <input ref={input} type="file" accept="image/*,video/*" multiple hidden onChange={(e) => { subir(e.target.files); e.target.value = ""; }} />
        <button className="btn btn-orange" disabled={subiendo} onClick={() => input.current?.click()} style={{ height: 58, padding: "0 26px", fontSize: 17 }}><Plus />{subiendo ? "Subiendo…" : "Elegir fotos o videos"}</button>
        {jobs.map((j, i) => (
          <div key={i} style={{ width: "100%", fontSize: 14 }}>
            {j.error ? <span style={{ color: "var(--orange-text)" }}>{j.name}: {j.error}</span>
              : <div style={{ height: 8, borderRadius: 8, background: "var(--paper)", overflow: "hidden" }}><div style={{ height: "100%", width: `${j.pct}%`, background: "var(--green)", transition: "width .2s" }} /></div>}
          </div>
        ))}
      </div>

      {mias.length > 0 && (
        <section>
          <h2 className="d" style={{ margin: "0 0 12px", fontSize: 26, fontWeight: 800 }}>Tus archivos <span className="s" style={{ color: "var(--muted)" }}>esperando aprobación</span></h2>
          <div className="media-grid">{mias.map((it) => <Thumb key={it.id} it={it} onOpen={() => setVer(it)} pending />)}</div>
        </section>
      )}

      <section>
        <h2 className="d" style={{ margin: "0 0 12px", fontSize: 26, fontWeight: 800 }}>Galería <span className="s" style={{ color: "var(--muted)" }}>({aprobadas.length})</span></h2>
        {items && aprobadas.length === 0 && <p className="s" style={{ fontSize: 26, margin: 0, color: "var(--muted)" }}>Todavía no hay fotos aprobadas.</p>}
        {!items && <p style={{ color: "var(--muted)" }}>Cargando…</p>}
        <div className="media-grid">{aprobadas.map((it) => <Thumb key={it.id} it={it} onOpen={() => setVer(it)} />)}</div>
      </section>

      {ver && (
        <div className="viewer" role="dialog" aria-modal="true" aria-label="Archivo" onClick={() => setVer(null)}>
          <div onClick={(e) => e.stopPropagation()} style={{ display: "flex", flexDirection: "column", gap: 12, alignItems: "center", maxWidth: "100%" }}>
            {ver.tipo === "video" ? <video src={ver.src} controls autoPlay playsInline className="viewer-media" /> : <img src={ver.src} alt={`Foto de ${ver.nombre}`} className="viewer-media" />}
            <div style={{ display: "flex", gap: 10, alignItems: "center", color: "var(--paper)", fontSize: 14 }}>
              <span>{ver.nombre}</span>
              <a className="btn btn-line-light" href={ver.src} download style={{ height: 40, padding: "0 16px", fontSize: 14 }}>Descargar</a>
              {ver.propia && <button className="btn btn-line-light" onClick={() => borrar(ver)} style={{ height: 40, padding: "0 16px", fontSize: 14 }}><Trash />Borrar</button>}
              <button className="btn btn-line-light" onClick={() => setVer(null)} style={{ height: 40, padding: "0 16px", fontSize: 14 }}>Cerrar</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Thumb({ it, onOpen, pending }: { it: Item; onOpen: () => void; pending?: boolean }) {
  return (
    <button className="thumb" onClick={onOpen} aria-label={`${it.tipo === "video" ? "Video" : "Foto"} de ${it.nombre}`} style={pending ? { opacity: 0.7 } : undefined}>
      {it.tipo === "video" ? <video src={it.src + "#t=0.1"} preload="metadata" muted playsInline /> : <img src={it.src} alt="" loading="lazy" decoding="async" />}
      {it.tipo === "video" && <span className="thumb-badge">Video</span>}
    </button>
  );
}
