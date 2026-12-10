/** Leitura dos artigos do blog. As páginas públicas só enxergam artigos publicados. */
import { and, desc, eq, isNotNull, lte } from "drizzle-orm";
import type { Db } from "@/db";
import { artigos } from "@/db/schema";

const publicado = () => and(eq(artigos.status, "publicado"), isNotNull(artigos.publicadoEm), lte(artigos.publicadoEm, new Date()));

export async function listarArtigosPublicados(db: Db) {
  return db
    .select({
      id: artigos.id,
      slug: artigos.slug,
      titulo: artigos.titulo,
      resumo: artigos.resumo,
      capaUrl: artigos.capaUrl,
      publicadoEm: artigos.publicadoEm,
      conteudo: artigos.conteudo,
    })
    .from(artigos)
    .where(publicado())
    .orderBy(desc(artigos.publicadoEm));
}

export async function getArtigoPublicado(db: Db, slug: string) {
  const [a] = await db.select().from(artigos).where(and(eq(artigos.slug, slug), publicado())).limit(1);
  return a ?? null;
}
