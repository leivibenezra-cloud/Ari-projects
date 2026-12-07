import type { Metadata, Viewport } from "next";
import "@fontsource-variable/bricolage-grotesque";
import "@fontsource-variable/rubik";
import "@fontsource/instrument-serif/400-italic.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "AQUAFUN · Parque Acuático Tigre · Jueves 24 de diciembre",
  description: "Solo para mujeres, con recato. Salida 8:15, regreso 15:00. Entrada $65.000. Inscripción previa.",
};

export const viewport: Viewport = { themeColor: "#EFEDE8", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-AR">
      <body>{children}</body>
    </html>
  );
}
