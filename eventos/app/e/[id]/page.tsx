import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { eventosPublicos, type EventoPublico } from "@/lib/db";
import { fecha, fechaTexto, money, wa, tel, hoyAR } from "@/lib/fmt";
import { Logo, WhatsApp, Arrow } from "../../icons";
import RegistrationForm from "../../RegistrationForm";

export const dynamic = "force-dynamic";
type P = { params: Promise<{ id: string }> };

async function get(id: string): Promise<EventoPublico | undefined> {
  return (await eventosPublicos()).find((e) => e.id === id);
}

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const e = await get((await params).id);
  if (!e) return { title: "Or Meir" };
  return { title: `${e.titulo}${e.lugar ? " · " + e.lugar : ""} · ${fechaTexto(e.fecha)} · Or Meir` };
}

/** "9:00 a 14:00" → the "a" in serif, like the original design. */
const Hora = ({ h }: { h: string }) => {
  const parts = h.split(" a ");
  return <>{parts.map((p, i) => <span key={i}>{i > 0 && <span className="s" style={{ fontSize: ".6em" }}> a </span>}{p}</span>)}</>;
};

export default async function Evento({ params }: P) {
  const e = await get((await params).id);
  if (!e) notFound();
  const f = fecha(e.fecha);
  const longest = Math.max(...e.titulo.split(/\s+/).map((w) => w.length));
  const cerrado = !e.abierto || e.fecha < hoyAR();
  const waLink = e.whatsapp ? wa(e.whatsapp) : null;
  const facts: { h: string; sub?: string; sky?: boolean }[] = [{ h: "Solo para mujeres" }, { h: "Con recato" }];
  if (e.edad_min > 0) facts.push({ h: `Desde ${e.edad_min} años`, sub: e.edad_min < 18 ? "Menores, con una adulta responsable" : undefined, sky: true });
  facts.push(e.cupos_limitados ? { h: "Cupos limitados", sub: "Inscripción previa", sky: true } : { h: "Inscripción previa", sky: true });

  return (
    <main>
      <header className="wrap top">
        <a href="/" aria-label="Or Meir, todos los eventos" className="brand"><Logo /><span>Or Meir</span></a>
        <nav className="nav" aria-label="Principal">
          {e.horario.length > 0 && <a href="#horario">Horario</a>}
          <a href="#info">Información</a>
          <a href="#inscripcion">Inscripción</a>
        </nav>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <span className="s hide-m" style={{ fontSize: 18, color: "var(--muted)" }}>B&quot;SD</span>
          {!cerrado && <a className="btn btn-dark" href="#inscripcion" style={{ height: 48, padding: "0 24px", fontSize: 15 }}>Inscribirme</a>}
        </div>
      </header>

      <section id="top" className="wrap hero">
        <div className="hero-text">
          <p className="eyebrow" style={{ margin: "0 0 24px", display: "inline-flex", alignItems: "center", gap: 10, fontSize: 13 }}>
            <span style={{ width: 28, height: 1.5, background: "var(--ink)" }} />Solo para mujeres · Con recato
          </p>
          <h1 className="d" style={{ fontSize: `min(184px, calc(100cqi / ${(longest * 0.7).toFixed(2)}))` }}>{e.titulo}</h1>
          {e.lugar && <p className="s" style={{ margin: "14px 0 0", fontSize: "clamp(32px,3.6vw,52px)", lineHeight: 1, color: "var(--orange-text)" }}>{e.lugar}</p>}
          <div style={{ marginTop: 40, display: "flex", flexWrap: "wrap", gap: 12 }}>
            {!cerrado && (
              <a className="btn btn-orange" href="#inscripcion" style={{ height: 62, padding: "0 10px 0 28px", gap: 28, fontSize: 18 }}>
                Inscribirme
                <span style={{ width: 44, height: 44, borderRadius: 999, background: "var(--ink)", color: "var(--paper)", display: "inline-flex", alignItems: "center", justifyContent: "center" }}><Arrow /></span>
              </a>
            )}
            {waLink && <a className="btn btn-line" href={waLink} style={{ height: 62, padding: "0 24px", fontSize: 16 }}><WhatsApp />WhatsApp {e.whatsapp_nombre}</a>}
          </div>
        </div>
        <div className="hero-art" aria-hidden="true">
          <div className="arch">
            <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice">
              <circle cx="230" cy="92" r="36" fill="#FF5A2A" />
              <g fill="none" stroke="#FBFAF7" strokeWidth="9" strokeLinecap="round">
                {[170, 210, 250, 290].map((y) => <path key={y} d={`M-20 ${y} q50 -34 100 0 t100 0 t100 0 t100 0 t100 0`} />)}
              </g>
            </svg>
          </div>
          <div className="date-ticket">
            <div className="eyebrow" style={{ padding: "18px 22px 14px", fontSize: 11, color: "var(--orange-soft)" }}>Fecha</div>
            <div className="ticket-cut" />
            <div style={{ padding: "16px 22px 22px", display: "flex", gap: 18, alignItems: "center" }}>
              <div className="d" style={{ fontSize: 64, fontWeight: 800, lineHeight: 0.85 }}>{f.dia}</div>
              <div style={{ borderLeft: "1px solid rgba(239,237,232,.2)", paddingLeft: 18 }}>
                <div className="d" style={{ fontSize: 24, fontWeight: 700 }}>{f.semana}</div>
                <div style={{ fontSize: 15, color: "rgba(239,237,232,.75)" }}>de {f.mes}</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {e.horario.length > 0 && (
        <section id="horario" className="band">
          <div className="wrap" style={{ paddingBlock: "clamp(56px,7vw,96px)" }}>
            <h2 className="d" style={{ margin: "0 0 56px", fontSize: "clamp(40px,5.4vw,76px)", lineHeight: 0.92, fontWeight: 800 }}>El día, <span className="s">hora por hora</span></h2>
            <ol className="route" style={{ listStyle: "none", margin: 0, padding: 0 }}>
              {e.horario.map((p, i) => {
                const edge = i === 0 || i === e.horario.length - 1;
                return (
                  <li key={i} className="stop" style={i === e.horario.length - 1 ? { paddingRight: 0 } : undefined}>
                    <span className={edge ? "dot big" : "dot"} />
                    <div className="d t"><Hora h={p.hora} /></div>
                    <div style={{ fontSize: 18, marginTop: 8 }}>{p.texto}</div>
                  </li>
                );
              })}
            </ol>
          </div>
        </section>
      )}

      <section id="info" className="wrap info">
        {e.precio > 0 && (
          <div className="price">
            <span className="eyebrow" style={{ color: "var(--orange-soft)" }}>Entrada</span>
            <div className="d" style={{ fontSize: "clamp(64px,7vw,104px)", fontWeight: 800, lineHeight: 0.9 }}>{money(e.precio)}</div>
            {e.nota && <p className="s" style={{ margin: 0, fontSize: 24, lineHeight: 1.2, color: "rgba(239,237,232,.85)" }}>{e.nota}</p>}
          </div>
        )}
        <div className="facts">
          {facts.map((x, i) => (
            <div key={x.h} className={x.sky ? "fact sky" : "fact"}>
              <div className="s n">{String(i + 1).padStart(2, "0")}</div>
              <div className="d h">{x.h}</div>
              {x.sub && <div style={{ fontSize: 15, marginTop: 8, lineHeight: 1.4 }}>{x.sub}</div>}
            </div>
          ))}
        </div>
      </section>

      <section id="inscripcion" className="wrap reg">
        <div style={{ flex: "1 1 340px", minWidth: 0 }}>
          <h2 className="d" style={{ margin: 0, fontSize: "clamp(44px,6vw,84px)", lineHeight: 0.92, fontWeight: 800 }}>Inscripción<br /><span className="s" style={{ color: "var(--orange-text)" }}>previa</span></h2>
          {!cerrado && !e.lleno && (
            <p style={{ margin: "24px 0 0", fontSize: 17, lineHeight: 1.55, color: "#4C4E55", maxWidth: 380 }}>
              Completá tus datos.{e.telefono && <> También podés inscribirte al <a href={tel(e.telefono)} style={{ fontWeight: 600, whiteSpace: "nowrap" }}>{e.telefono}</a>.</>}
            </p>
          )}
        </div>
        <div className="reg-card">
          {cerrado ? <p className="s" style={{ margin: 0, fontSize: 34 }}>La inscripción está cerrada.</p>
            : e.lleno ? <p className="s" style={{ margin: 0, fontSize: 34 }}>No quedan lugares.</p>
            : <RegistrationForm evento={{ id: e.id, titulo: e.titulo, edadMin: e.edad_min, cuando: fechaTexto(e.fecha) + (e.horario[0] ? `, ${e.horario[0].texto.toLowerCase()} ${e.horario[0].hora}` : ""), whatsappNombre: e.whatsapp_nombre, waLink }} />}
        </div>
      </section>

      <section className="wrap" style={{ paddingBottom: "clamp(64px,8vw,112px)" }}>
        <a href={`/e/${e.id}/fotos`} className="ev-card" style={{ alignItems: "center", justifyContent: "space-between", padding: "clamp(22px,3vw,36px)", gap: 20 }}>
          <div>
            <div className="d" style={{ fontSize: "clamp(32px,4vw,52px)", fontWeight: 800, lineHeight: 0.95 }}>Fotos <span className="s" style={{ color: "var(--orange-text)" }}>y videos</span></div>
            <p style={{ margin: "10px 0 0", fontSize: 16, color: "var(--muted)" }}>Solo para las inscriptas: mirá y compartí las fotos y videos del evento.</p>
          </div>
          <span className="ev-arrow"><Arrow /></span>
        </a>
      </section>

      <footer className="foot">
        <div className="wrap" style={{ paddingBlock: "clamp(64px,8vw,112px) 40px" }}>
          <h2 className="d" style={{ margin: "0 0 48px", fontSize: "clamp(56px,9vw,140px)", lineHeight: 0.85, fontWeight: 800 }}>¡LAS<br /><span className="s" style={{ color: "var(--orange-soft)" }}>esperamos!</span></h2>
          {(e.telefono || waLink) && (
            <div style={{ display: "flex", flexWrap: "wrap", gap: 16, paddingBottom: 48, borderBottom: "1px solid rgba(239,237,232,.15)" }}>
              {e.telefono && (
                <a className="contact" href={tel(e.telefono)} style={{ border: "1px solid rgba(239,237,232,.2)" }}>
                  <span style={{ fontSize: 13, color: "rgba(239,237,232,.65)" }}>Inscripción previa</span>
                  <span className="d" style={{ fontSize: 32, fontWeight: 700 }}>{e.telefono}</span>
                </a>
              )}
              {waLink && (
                <a className="contact" href={waLink} style={{ background: "var(--paper)", color: "var(--ink)" }}>
                  <span style={{ fontSize: 13, color: "var(--muted)" }}>WhatsApp {e.whatsapp_nombre}</span>
                  <span className="d" style={{ fontSize: 32, fontWeight: 700 }}>{e.whatsapp}</span>
                </a>
              )}
            </div>
          )}
          <p style={{ margin: 0, paddingTop: 24, fontSize: 14, color: "rgba(239,237,232,.65)", display: "flex", justifyContent: "space-between", gap: 16 }}>
            <span>B&quot;SD</span><a href="/" style={{ textDecoration: "underline" }}>Organización Or Meir · Todos los eventos</a>
          </p>
        </div>
      </footer>
    </main>
  );
}
