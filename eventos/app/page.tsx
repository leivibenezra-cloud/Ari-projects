import { eventosPublicos } from "@/lib/db";
import { fecha, money, hoyAR } from "@/lib/fmt";
import { Logo, Arrow } from "./icons";

export const dynamic = "force-dynamic";

export default async function Home() {
  const hoy = hoyAR();
  const eventos = (await eventosPublicos()).filter((e) => e.fecha >= hoy);
  return (
    <main style={{ minHeight: "100dvh", display: "flex", flexDirection: "column" }}>
      <header className="wrap top">
        <a href="/" className="brand" aria-label="Or Meir, inicio"><Logo /><span>Or Meir</span></a>
        <span className="s" style={{ fontSize: 18, color: "var(--muted)" }}>B&quot;SD</span>
      </header>

      <section className="wrap" style={{ paddingTop: "clamp(24px,5vw,72px)" }}>
        <p className="eyebrow" style={{ margin: "0 0 24px", display: "inline-flex", alignItems: "center", gap: 10, fontSize: 13 }}>
          <span style={{ width: 28, height: 1.5, background: "var(--ink)" }} />Solo para mujeres · Con recato
        </p>
        <h1 className="d" style={{ margin: 0, fontSize: "clamp(72px,14vw,200px)", lineHeight: 0.88, fontWeight: 800, letterSpacing: "-0.06em" }}>OR<br />MEIR</h1>
        <p className="s" style={{ margin: "14px 0 0", fontSize: "clamp(32px,3.6vw,52px)", lineHeight: 1, color: "var(--orange-text)" }}>Organización</p>
      </section>

      <section className="wrap" aria-labelledby="prox" style={{ paddingBlock: "clamp(56px,8vw,112px)", flex: 1 }}>
        <h2 id="prox" className="d" style={{ margin: "0 0 28px", fontSize: "clamp(36px,4.6vw,64px)", lineHeight: 0.95, fontWeight: 800 }}>Próximos <span className="s">eventos</span></h2>
        {eventos.length === 0 && <p className="s" style={{ fontSize: 30, margin: 0, color: "var(--muted)" }}>Pronto, nuevos eventos.</p>}
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {eventos.map((e) => {
            const f = fecha(e.fecha);
            return (
              <a key={e.id} href={`/e/${e.id}`} className="ev-card">
                <div className="ev-date">
                  <div className="d" style={{ fontSize: 64, fontWeight: 800, lineHeight: 0.85 }}>{f.dia}</div>
                  <div style={{ fontSize: 13, marginTop: 8, color: "rgba(239,237,232,.75)" }}>{f.semana}<br /> de {f.mes}</div>
                </div>
                <div style={{ flex: "1 1 220px", minWidth: 0, padding: "clamp(20px,2.6vw,32px)" }}>
                  <div className="d" style={{ fontSize: "clamp(36px,4.4vw,60px)", fontWeight: 800, lineHeight: 0.95, overflowWrap: "anywhere" }}>{e.titulo}</div>
                  {e.lugar && <div className="s" style={{ fontSize: 26, color: "var(--orange-text)", marginTop: 6 }}>{e.lugar}</div>}
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "6px 18px", marginTop: 14, fontSize: 15, color: "var(--muted)" }}>
                    {e.horario[0] && <span>{e.horario[0].texto} {e.horario[0].hora}</span>}
                    {e.precio > 0 && <span>Entrada {money(e.precio)}</span>}
                    {e.edad_min > 0 && <span>Desde {e.edad_min} años</span>}
                  </div>
                </div>
                <span className="ev-go">{!e.abierto ? "Inscripción cerrada" : e.lleno ? "Sin lugares" : "Ver e inscribirme"}<span className="ev-arrow"><Arrow /></span></span>
              </a>
            );
          })}
        </div>
      </section>

      <footer className="foot">
        <div className="wrap" style={{ paddingBlock: "28px", display: "flex", justifyContent: "space-between", gap: 16, fontSize: 14, color: "rgba(239,237,232,.7)" }}>
          <span>Organización Or Meir</span><span>B&quot;SD</span>
        </div>
      </footer>
    </main>
  );
}
