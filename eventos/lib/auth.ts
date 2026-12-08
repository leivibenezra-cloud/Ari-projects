import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

export const COOKIE = "gestion";

function token(): string {
  return createHmac("sha256", process.env.EVENTOS_DB_KEY!).update(process.env.ADMIN_PASSWORD!).digest("hex");
}

function same(a: string, b: string): boolean {
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export function passwordOk(p: string): boolean {
  return same(p, process.env.ADMIN_PASSWORD!);
}

export function sessionToken(): string {
  return token();
}

export async function isAdmin(): Promise<boolean> {
  const c = (await cookies()).get(COOKIE)?.value;
  return !!c && same(c, token());
}

export const dbKey = () => process.env.EVENTOS_DB_KEY!;
