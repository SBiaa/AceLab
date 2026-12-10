/**
 * DAL de conteúdo (Fase 2): posts, métricas, campanhas e indicadores.
 * Mesma regra do dal.ts: toda função recebe o `actor` e checa acesso à empresa no servidor.
 * Cliente só enxerga posts PUBLICADOS (rascunhos e aprovação entram na Fase 3).
 */
import { and, desc, eq, gte, inArray, lt } from "drizzle-orm";
import type { Db } from "@/db";
import {
  campanhaMetricas,
  campanhas,
  indicadoresMes,
  postMetricas,
  posts,
  type Campanha,
  type CampanhaMetrica,
  type Post,
  type PostMetrica,
} from "@/db/schema";
import { AcessoNegadoError, assertEmpresaAcesso, proximoMes, type Actor } from "./dal";

/** Última métrica de cada post (a mais recente por `coletadoEm`). */
export async function ultimasMetricasDePosts(db: Db, postIds: string[]): Promise<Map<string, PostMetrica>> {
  const map = new Map<string, PostMetrica>();
  if (postIds.length === 0) return map;
  const rows = await db
    .select()
    .from(postMetricas)
    .where(inArray(postMetricas.postId, postIds))
    .orderBy(desc(postMetricas.coletadoEm));
  for (const r of rows) if (!map.has(r.postId)) map.set(r.postId, r);
  return map;
}

export type PostComMetrica = Post & { metrica: PostMetrica | null };

export async function listPostsPublicados(
  db: Db,
  actor: Actor,
  empresaId: string,
  competencia: string
): Promise<PostComMetrica[]> {
  await assertEmpresaAcesso(db, actor, empresaId);
  const rows = await db
    .select()
    .from(posts)
    .where(
      and(
        eq(posts.empresaId, empresaId),
        eq(posts.status, "publicado"),
        gte(posts.dataPublicada, competencia),
        lt(posts.dataPublicada, proximoMes(competencia))
      )
    )
    .orderBy(desc(posts.dataPublicada));
  const m = await ultimasMetricasDePosts(db, rows.map((p) => p.id));
  return rows.map((p) => ({ ...p, metrica: m.get(p.id) ?? null }));
}

/** Um post. Cliente só abre posts publicados da própria empresa. */
export async function getPost(db: Db, actor: Actor, postId: string): Promise<PostComMetrica | null> {
  const [p] = await db.select().from(posts).where(eq(posts.id, postId)).limit(1);
  if (!p) return null;
  await assertEmpresaAcesso(db, actor, p.empresaId);
  if (actor.papel !== "admin" && p.status !== "publicado") throw new AcessoNegadoError();
  const m = await ultimasMetricasDePosts(db, [p.id]);
  return { ...p, metrica: m.get(p.id) ?? null };
}

export type ResumoMes = {
  totalPosts: number;
  totalAlcancado: number;
  totalMesAnterior: number | null;
  /** variação percentual vs mês anterior (null se não há base de comparação) */
  variacaoPct: number | null;
  melhorPost: PostComMetrica | null;
  ultimaAtualizacao: Date | null;
};

export function calcularResumo(atual: PostComMetrica[], anterior: PostComMetrica[]): ResumoMes {
  const soma = (l: PostComMetrica[]) => l.reduce((s, p) => s + (p.metrica?.alcance ?? 0), 0);
  const totalAlcancado = soma(atual);
  const totalMesAnterior = anterior.length > 0 ? soma(anterior) : null;
  const variacaoPct =
    totalMesAnterior && totalMesAnterior > 0
      ? Math.round(((totalAlcancado - totalMesAnterior) / totalMesAnterior) * 100)
      : null;
  const comMetrica = atual.filter((p) => p.metrica);
  const melhorPost = comMetrica.length
    ? comMetrica.reduce((a, b) => ((b.metrica?.alcance ?? 0) > (a.metrica?.alcance ?? 0) ? b : a))
    : null;
  const datas = atual.map((p) => p.metrica?.coletadoEm).filter((d): d is Date => !!d);
  const ultimaAtualizacao = datas.length ? new Date(Math.max(...datas.map((d) => d.getTime()))) : null;
  return { totalPosts: atual.length, totalAlcancado, totalMesAnterior, variacaoPct, melhorPost, ultimaAtualizacao };
}

export function mesAnterior(competencia: string): string {
  const [y, m] = competencia.split("-").map(Number);
  return new Date(Date.UTC(y, m - 2, 1)).toISOString().slice(0, 10);
}

export async function getResumoDoMes(db: Db, actor: Actor, empresaId: string, competencia: string) {
  const [atual, anterior] = await Promise.all([
    listPostsPublicados(db, actor, empresaId, competencia),
    listPostsPublicados(db, actor, empresaId, mesAnterior(competencia)),
  ]);
  return { posts: atual, resumo: calcularResumo(atual, anterior) };
}

// ───────── campanhas ─────────

export type CampanhaView = Campanha & {
  metrica: CampanhaMetrica | null;
  resultados: number;
  custoPorResultadoCentavos: number | null;
};

/** Pessoas alcançadas por mês nos últimos `n` meses até a competência (para o gráfico do relatório). */
export async function getAlcancePorMes(
  db: Db,
  actor: Actor,
  empresaId: string,
  competencia: string,
  n = 6
): Promise<{ competencia: string; alcance: number; posts: number }[]> {
  await assertEmpresaAcesso(db, actor, empresaId);
  const meses: string[] = [competencia];
  for (let i = 1; i < n; i++) meses.unshift(mesAnterior(meses[0]));
  const rows = await db
    .select()
    .from(posts)
    .where(
      and(
        eq(posts.empresaId, empresaId),
        eq(posts.status, "publicado"),
        gte(posts.dataPublicada, meses[0]),
        lt(posts.dataPublicada, proximoMes(competencia))
      )
    );
  const m = await ultimasMetricasDePosts(db, rows.map((p) => p.id));
  const porMes = new Map(meses.map((c) => [c, { competencia: c, alcance: 0, posts: 0 }]));
  for (const p of rows) {
    const k = `${p.dataPublicada!.slice(0, 7)}-01`;
    const alvo = porMes.get(k);
    if (!alvo) continue;
    alvo.posts++;
    alvo.alcance += m.get(p.id)?.alcance ?? 0;
  }
  return [...porMes.values()];
}

export async function comMetricasDeCampanha(db: Db, rows: Campanha[]): Promise<CampanhaView[]> {
  const ids = rows.map((c) => c.id);
  const latest = new Map<string, CampanhaMetrica>();
  if (ids.length) {
    const ms = await db
      .select()
      .from(campanhaMetricas)
      .where(inArray(campanhaMetricas.campanhaId, ids))
      .orderBy(desc(campanhaMetricas.coletadoEm));
    for (const m of ms) if (!latest.has(m.campanhaId)) latest.set(m.campanhaId, m);
  }
  return rows.map((c) => {
    const metrica = latest.get(c.id) ?? null;
    const resultados = metrica ? metrica.conversasWhatsapp + metrica.leads : 0;
    const custo = metrica
      ? (metrica.custoPorResultadoCentavos ??
        (resultados > 0 ? Math.round(metrica.investidoCentavos / resultados) : null))
      : null;
    return { ...c, metrica, resultados, custoPorResultadoCentavos: custo };
  });
}

/** Campanhas visíveis ao cliente (as "planejadas" ainda não aparecem). */
export async function listCampanhas(db: Db, actor: Actor, empresaId: string): Promise<CampanhaView[]> {
  await assertEmpresaAcesso(db, actor, empresaId);
  const rows = await db
    .select()
    .from(campanhas)
    .where(and(eq(campanhas.empresaId, empresaId), inArray(campanhas.status, ["ativa", "pausada", "encerrada"])))
    .orderBy(desc(campanhas.inicio));
  return comMetricasDeCampanha(db, rows);
}

// ───────── indicadores do mês ─────────

export async function getIndicadores(db: Db, actor: Actor, empresaId: string, competencia: string) {
  await assertEmpresaAcesso(db, actor, empresaId);
  const [r] = await db
    .select()
    .from(indicadoresMes)
    .where(and(eq(indicadoresMes.empresaId, empresaId), eq(indicadoresMes.competencia, competencia)))
    .limit(1);
  return r ?? null;
}
