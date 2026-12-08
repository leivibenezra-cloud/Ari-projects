/** Shared helpers, safe on server and client. */
export function fecha(iso: string) {
  const d = new Date(iso + "T12:00:00Z");
  const f = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("es-AR", { timeZone: "UTC", ...o }).format(d);
  const semana = f({ weekday: "long" });
  return { dia: f({ day: "numeric" }), semana: semana[0].toUpperCase() + semana.slice(1), mes: f({ month: "long" }), anio: f({ year: "numeric" }) };
}
export const fechaTexto = (iso: string) => { const x = fecha(iso); return `${x.semana} ${x.dia} de ${x.mes}`; };
export const money = (n: number) => "$" + Math.max(0, n).toLocaleString("es-AR");
/** Argentine mobile number → wa.me link. */
export const wa = (phone: string) => {
  let d = phone.replace(/\D/g, "");
  if (d.startsWith("54")) d = d.slice(2);
  if (d.startsWith("0")) d = d.slice(1);
  if (d.startsWith("9")) d = d.slice(1);
  return "https://wa.me/549" + d;
};
export const tel = (phone: string) => { let d = phone.replace(/\D/g, ""); if (d.startsWith("54")) d = d.slice(2); return "tel:+549" + d.replace(/^0?9?/, ""); };
export const hoyAR = () => new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10);
