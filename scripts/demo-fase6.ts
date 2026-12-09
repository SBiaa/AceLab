/** Dados fictícios da Fase 6 (só dev): um post com números "automáticos" e uma conexão de Instagram de mentira. Idempotente. */
import { loadEnv } from "./_env";
loadEnv();
import { eq } from "drizzle-orm";
import { createDb } from "../src/db";
import { conexoesMeta, empresas, postMetricas, posts } from "../src/db/schema";
import { cifrar } from "../src/lib/cripto";

async function main() {
  if (!process.env.DATABASE_URL || process.env.DATABASE_URL === process.env.DATABASE_URL_MAIN) throw new Error("Recusado: banco de produção.");
  const db = createDb(process.env.DATABASE_URL);
  const [emp] = await db.select().from(empresas).where(eq(empresas.nome, "Padaria Exemplo (teste)")).limit(1);
  if (!emp) throw new Error("Rode npm run db:seed antes.");
  const hoje = new Date().toISOString().slice(0, 10);
  const titulo = "Reels da fornada de sexta (teste automático)";
  const [existe] = await db.select().from(posts).where(eq(posts.titulo, titulo)).limit(1);
  if (!existe) {
    const [po] = await db
      .insert(posts)
      .values({ empresaId: emp.id, titulo, tipo: "reels", status: "publicado", dataPublicada: hoje, dataPrevista: hoje, link: "https://www.instagram.com/reel/DEMO123abc/", legenda: "Exemplo fictício" })
      .returning();
    await db.insert(postMetricas).values({ postId: po.id, alcance: 3120, visualizacoes: 4890, curtidas: 212, comentarios: 18, salvamentos: 64, compartilhamentos: 31, fonte: "meta" });
  }
  await db
    .insert(conexoesMeta)
    .values({ empresaId: emp.id, igUserId: "17841400000000", igUsername: "padaria_exemplo", tokenCifrado: cifrar("TOKEN-FALSO-APENAS-PARA-DEMONSTRACAO"), status: "ativa" })
    .onConflictDoNothing();
  console.log("Dados fictícios da Fase 6 prontos.");
}
main().catch((e) => { console.error(e.message); process.exit(1); });
