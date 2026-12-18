/**
 * Dados da ferramenta de Insights. REGRA: cada pessoa só lê e grava o que é dela
 * (todo filtro passa por `usuarioId = actor.id`, inclusive para admin).
 */
import { and, asc, desc, eq, gte, lt } from "drizzle-orm";
import type { Db } from "@/db";
import { insightsPerfis, insightsPosts, insightsSeguidores, type PostTipo, type RedeSocial } from "@/db/schema";
import { AcessoNegadoError, type Actor } from "./dal";

export const MAX_PERFIS = 10;

export class InsightsInvalidoError extends Error {
  constructor(msg: string) {
    super(msg);
    this.name = "InsightsInvalidoError";
  }
}

export async function listPerfis(db: Db, actor: Actor) {
  return db.select().from(insightsPerfis).where(eq(insightsPerfis.usuarioId, actor.id)).orderBy(asc(insightsPerfis.criadoEm));
}

export async function getPerfilInsights(db: Db, actor: Actor, id: string) {
  const [p] = await db
    .select()
    .from(insightsPerfis)
    .where(and(eq(insightsPerfis.id, id), eq(insightsPerfis.usuarioId, actor.id)))
    .limit(1);
  return p ?? null;
}

async function exigirPerfil(db: Db, actor: Actor, id: string) {
  const p = await getPerfilInsights(db, actor, id);
  if (!p) throw new AcessoNegadoError();
  return p;
}

export async function criarPerfil(db: Db, actor: Actor, dados: { rede: RedeSocial; arroba: string; seguidores: number | null; hoje: string }) {
  const atuais = await listPerfis(db, actor);
  if (atuais.length >= MAX_PERFIS) throw new InsightsInvalidoError(`Você pode acompanhar até ${MAX_PERFIS} perfis.`);
  if (atuais.some((p) => p.rede === dados.rede && p.arroba.toLowerCase() === dados.arroba.toLowerCase())) {
    throw new InsightsInvalidoError("Esse perfil já está cadastrado.");
  }
  const [p] = await db.insert(insightsPerfis).values({ usuarioId: actor.id, rede: dados.rede, arroba: dados.arroba }).returning();
  if (dados.seguidores !== null) await registrarSeguidores(db, actor, p.id, dados.hoje, dados.seguidores);
  return p;
}

export async function apagarPerfil(db: Db, actor: Actor, id: string) {
  await exigirPerfil(db, actor, id);
  await db.delete(insightsPerfis).where(and(eq(insightsPerfis.id, id), eq(insightsPerfis.usuarioId, actor.id)));
}

/** Um número por perfil por dia: registrar de novo no mesmo dia substitui. */
export async function registrarSeguidores(db: Db, actor: Actor, perfilId: string, data: string, seguidores: number) {
  await exigirPerfil(db, actor, perfilId);
  await db
    .insert(insightsSeguidores)
    .values({ perfilId, data, seguidores })
    .onConflictDoUpdate({ target: [insightsSeguidores.perfilId, insightsSeguidores.data], set: { seguidores } });
}

export async function listSeguidores(db: Db, actor: Actor, perfilId: string) {
  await exigirPerfil(db, actor, perfilId);
  return db.select().from(insightsSeguidores).where(eq(insightsSeguidores.perfilId, perfilId)).orderBy(asc(insightsSeguidores.data));
}

export type DadosPost = {
  perfilId: string;
  publicadoEm: Date;
  formato: PostTipo;
  tema: string | null;
  link: string | null;
  alcance: number;
  visualizacoes: number;
  curtidas: number;
  comentarios: number;
  salvamentos: number;
  compartilhamentos: number;
  seguidoresGanhos: number;
};

/** Posts da pessoa no intervalo [desde, ate), do mais novo para o mais antigo. */
export async function listPostsInsights(db: Db, actor: Actor, f: { perfilId?: string | null; desde?: Date; ate?: Date } = {}) {
  const conds = [eq(insightsPosts.usuarioId, actor.id)];
  if (f.perfilId) conds.push(eq(insightsPosts.perfilId, f.perfilId));
  if (f.desde) conds.push(gte(insightsPosts.publicadoEm, f.desde));
  if (f.ate) conds.push(lt(insightsPosts.publicadoEm, f.ate));
  return db
    .select()
    .from(insightsPosts)
    .where(and(...conds))
    .orderBy(desc(insightsPosts.publicadoEm));
}

export async function getPostInsights(db: Db, actor: Actor, id: string) {
  const [p] = await db
    .select()
    .from(insightsPosts)
    .where(and(eq(insightsPosts.id, id), eq(insightsPosts.usuarioId, actor.id)))
    .limit(1);
  return p ?? null;
}

export async function criarPostInsights(db: Db, actor: Actor, dados: DadosPost) {
  await exigirPerfil(db, actor, dados.perfilId);
  const [p] = await db
    .insert(insightsPosts)
    .values({ ...dados, usuarioId: actor.id })
    .returning();
  return p;
}

export async function atualizarPostInsights(db: Db, actor: Actor, id: string, dados: DadosPost) {
  if (!(await getPostInsights(db, actor, id))) throw new AcessoNegadoError();
  await exigirPerfil(db, actor, dados.perfilId);
  await db
    .update(insightsPosts)
    .set({ ...dados, atualizadoEm: new Date() })
    .where(and(eq(insightsPosts.id, id), eq(insightsPosts.usuarioId, actor.id)));
}

export async function apagarPostInsights(db: Db, actor: Actor, id: string) {
  if (!(await getPostInsights(db, actor, id))) throw new AcessoNegadoError();
  await db.delete(insightsPosts).where(and(eq(insightsPosts.id, id), eq(insightsPosts.usuarioId, actor.id)));
}
