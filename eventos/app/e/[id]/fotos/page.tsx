import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { eventosPublicos } from "@/lib/db";
import { fechaTexto } from "@/lib/fmt";
import { participante, prefijo } from "@/lib/galeria";
import { Logo } from "../../../icons";
import Galeria from "./Galeria";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Fotos y videos · Or Meir", robots: { index: false, follow: false } };

export default async function Fotos({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const e = (await eventosPublicos()).find((x) => x.id === id);
  if (!e) notFound();
  const yo = await participante(e.id);
  return (
    <main style={{ minHeight: "100dvh" }}>
      <header className="wrap top">
        <a href="/" className="brand" aria-label="Or Meir, todos los eventos"><Logo /><span>Or Meir</span></a>
        <a href={`/e/${e.id}`} style={{ fontSize: 15, fontWeight: 500 }}>Volver al evento</a>
      </header>
      <section className="wrap" style={{ paddingBlock: "clamp(16px,3vw,40px) 80px" }}>
        <p className="eyebrow" style={{ margin: "0 0 16px", fontSize: 13 }}>{e.titulo} · {fechaTexto(e.fecha)}</p>
        <h1 className="d" style={{ margin: 0, fontSize: "clamp(52px,9vw,120px)", lineHeight: 0.9, fontWeight: 800 }}>Fotos<br /><span className="s" style={{ color: "var(--orange-text)" }}>y videos</span></h1>
        <Galeria evento={e.id} carpeta={yo ? prefijo(e.id, yo) : null} />
      </section>
    </main>
  );
}
