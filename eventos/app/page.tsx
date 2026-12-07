import { Logo, WhatsApp, Arrow } from "./icons";
import RegistrationForm from "./RegistrationForm";

const WA_VALERIA = "https://wa.me/5491135638662";

export default function Home() {
  return (
    <main>
      <header className="wrap top">
        <a href="#top" aria-label="Inicio" style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <Logo />
        </a>
        <nav className="nav" aria-label="Principal">
          <a href="#horario">Horario</a>
          <a href="#info">Información</a>
          <a href="#inscripcion">Inscripción</a>
        </nav>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <span className="s hide-m" style={{ fontSize: 18, color: "var(--muted)" }}>B&quot;SD</span>
          <a className="btn btn-dark" href="#inscripcion" style={{ height: 48, padding: "0 24px", fontSize: 15 }}>Inscribirme</a>
        </div>
      </header>

      <section id="top" className="wrap hero">
        <div className="hero-text">
          <p className="eyebrow" style={{ margin: "0 0 24px", display: "inline-flex", alignItems: "center", gap: 10, fontSize: 13 }}>
            <span style={{ width: 28, height: 1.5, background: "var(--ink)" }} />Solo para mujeres · Con recato
          </p>
          <h1 className="d">AQUA<br />FUN</h1>
          <p className="s" style={{ margin: "14px 0 0", fontSize: "clamp(32px,3.6vw,52px)", lineHeight: 1, color: "var(--orange-text)" }}>Parque Acuático Tigre</p>
          <div style={{ marginTop: 40, display: "flex", flexWrap: "wrap", gap: 12 }}>
            <a className="btn btn-orange" href="#inscripcion" style={{ height: 62, padding: "0 10px 0 28px", gap: 28, fontSize: 18 }}>
              Inscribirme
              <span style={{ width: 44, height: 44, borderRadius: 999, background: "var(--ink)", color: "var(--paper)", display: "inline-flex", alignItems: "center", justifyContent: "center" }}><Arrow /></span>
            </a>
            <a className="btn btn-line" href={WA_VALERIA} style={{ height: 62, padding: "0 24px", fontSize: 16 }}><WhatsApp />WhatsApp Valeria</a>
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
              <div className="d" style={{ fontSize: 64, fontWeight: 800, lineHeight: 0.85 }}>24</div>
              <div style={{ borderLeft: "1px solid rgba(239,237,232,.2)", paddingLeft: 18 }}>
                <div className="d" style={{ fontSize: 24, fontWeight: 700 }}>Jueves</div>
                <div style={{ fontSize: 15, color: "rgba(239,237,232,.75)" }}>de diciembre</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="horario" className="band">
        <div className="wrap" style={{ paddingBlock: "clamp(56px,7vw,96px)" }}>
          <h2 className="d" style={{ margin: "0 0 56px", fontSize: "clamp(40px,5.4vw,76px)", lineHeight: 0.92, fontWeight: 800 }}>El día, <span className="s">hora por hora</span></h2>
          <ol className="route" style={{ listStyle: "none", margin: 0, padding: 0 }}>
            <li className="stop"><span className="dot big" /><div className="d t">8:15</div><div style={{ fontSize: 18, marginTop: 8 }}>Salida</div></li>
            <li className="stop"><span className="dot" /><div className="d t">9:00<span className="s" style={{ fontSize: ".6em" }}> a </span>14:00</div><div style={{ fontSize: 18, marginTop: 8 }}>Juegos acuáticos</div></li>
            <li className="stop" style={{ paddingRight: 0 }}><span className="dot big" /><div className="d t">15:00</div><div style={{ fontSize: 18, marginTop: 8 }}>Regreso</div></li>
          </ol>
        </div>
      </section>

      <section id="info" className="wrap info">
        <div className="price">
          <span className="eyebrow" style={{ color: "var(--orange-soft)" }}>Entrada</span>
          <div className="d" style={{ fontSize: "clamp(64px,7vw,104px)", fontWeight: 800, lineHeight: 0.9 }}>$65.000</div>
          <p className="s" style={{ margin: 0, fontSize: 24, lineHeight: 1.2, color: "rgba(239,237,232,.85)" }}>El maser será para la organización Or Meir.</p>
        </div>
        <div className="facts">
          <div className="fact"><div className="s n">01</div><div className="d h">Solo para mujeres</div></div>
          <div className="fact"><div className="s n">02</div><div className="d h">Con recato</div></div>
          <div className="fact sky"><div className="s n">03</div><div className="d h">Desde 16 años</div><div style={{ fontSize: 15, marginTop: 8, lineHeight: 1.4 }}>Menores, con una adulta responsable</div></div>
          <div className="fact sky"><div className="s n">04</div><div className="d h">Cupos limitados</div><div style={{ fontSize: 15, marginTop: 8, lineHeight: 1.4 }}>Inscripción previa</div></div>
        </div>
      </section>

      <section id="inscripcion" className="wrap reg">
        <div style={{ flex: "1 1 340px", minWidth: 0 }}>
          <h2 className="d" style={{ margin: 0, fontSize: "clamp(44px,6vw,84px)", lineHeight: 0.92, fontWeight: 800 }}>Inscripción<br /><span className="s" style={{ color: "var(--orange-text)" }}>previa</span></h2>
          <p style={{ margin: "24px 0 0", fontSize: 17, lineHeight: 1.55, color: "#4C4E55", maxWidth: 380 }}>Completá tus datos. También podés inscribirte al <a href="tel:+5491166759209" style={{ fontWeight: 600, whiteSpace: "nowrap" }}>11 6675 9209</a>.</p>
        </div>
        <div className="reg-card"><RegistrationForm /></div>
      </section>

      <footer className="foot">
        <div className="wrap" style={{ paddingBlock: "clamp(64px,8vw,112px) 40px" }}>
          <h2 className="d" style={{ margin: "0 0 48px", fontSize: "clamp(56px,9vw,140px)", lineHeight: 0.85, fontWeight: 800 }}>¡LAS<br /><span className="s" style={{ color: "var(--orange-soft)" }}>esperamos!</span></h2>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 16, paddingBottom: 48, borderBottom: "1px solid rgba(239,237,232,.15)" }}>
            <a className="contact" href="tel:+5491166759209" style={{ border: "1px solid rgba(239,237,232,.2)" }}>
              <span style={{ fontSize: 13, color: "rgba(239,237,232,.65)" }}>Inscripción previa</span>
              <span className="d" style={{ fontSize: 32, fontWeight: 700 }}>11 6675 9209</span>
            </a>
            <a className="contact" href={WA_VALERIA} style={{ background: "var(--paper)", color: "var(--ink)" }}>
              <span style={{ fontSize: 13, color: "var(--muted)" }}>WhatsApp Valeria</span>
              <span className="d" style={{ fontSize: 32, fontWeight: 700 }}>11 3563 8662</span>
            </a>
          </div>
          <p style={{ margin: 0, paddingTop: 24, fontSize: 14, color: "rgba(239,237,232,.65)" }}>B&quot;SD</p>
        </div>
      </footer>
    </main>
  );
}
