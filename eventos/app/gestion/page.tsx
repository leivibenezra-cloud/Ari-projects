import type { Metadata } from "next";
import { isAdmin } from "@/lib/auth";
import Login from "./Login";
import Panel from "./Panel";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Gestión · AQUAFUN", robots: { index: false, follow: false } };

export default async function Gestion() {
  return (await isAdmin()) ? <Panel /> : <Login />;
}
