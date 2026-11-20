import { createHmac } from "node:crypto";
import { and, count, eq, gte } from "drizzle-orm";
import { headers } from "next/headers";
import type { Db } from "@/db";
import { limitesUso } from "@/db/schema";

/** Hash da chave: não guardamos IP nem e-mail em claro (LGPD). */
export function chaveDeLimite(acao: string, valor: string): string {
  const segredo = process.env.AUTH_SECRET ?? "dev";
  return `${acao}:${createHmac("sha256", segredo).update(valor.toLowerCase()).digest("hex").slice(0, 32)}`;
}

/** Conta usos na janela; se ainda houver cota, registra este uso e devolve true. */
export async function consumirCota(db: Db, chave: string, max: number, janelaMin: number, agora = new Date()): Promise<boolean> {
  const desde = new Date(agora.getTime() - janelaMin * 60_000);
  const [{ n }] = await db
    .select({ n: count() })
    .from(limitesUso)
    .where(and(eq(limitesUso.chave, chave), gte(limitesUso.criadoEm, desde)));
  if (Number(n) >= max) return false;
  await db.insert(limitesUso).values({ chave });
  return true;
}

export async function ipDaRequisicao(): Promise<string | null> {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || null;
}
