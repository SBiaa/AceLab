/**
 * DAL da Fase 3: aprovação de posts, metas x resultado e dados do relatório mensal.
 * Mesma regra: toda função recebe o `actor` e checa acesso à empresa no servidor.
 */
import { and, asc, desc, eq, gte, inArray } from "drizzle-orm";
import type { Db } from "@/db";
import {
  empresas,
  metas,
  postComentarios,
  posts,
  relatorios,
  usuarios,
  type MetaIndicador,
  type Post,
} from "@/db/schema";
import { lerMeta, METAS_ORDEM, type MetaView } from "@/lib/metas";
import { AcessoNegadoError, assertEmpresaAcesso, getMeuPlano, type Actor } from "./dal";
import { getIndicadores, getResumoDoMes, listCampanhas } from "./dal-conteudo";

// ───────── aprovação ─────────

export async function listPostsParaAprovar(db: Db, actor: Actor, empresaId: string): Promise<Post[]> {
  await assertEmpresaAcesso(db, actor, empresaId);
  return db
    .select()
    .from(posts)
    .where(and(eq(posts.empresaId, empresaId), eq(posts.status, "aguardando_aprovacao")))
    .orderBy(asc(posts.dataPrevista), asc(posts.criadoEm));
}

/** Segunda-feira da semana de uma data ISO (YYYY-MM-DD). */
export function inicioDaSemana(iso: string): string {
  const d = new Date(`${iso}T00:00:00Z`);
  const dow = (d.getUTCDay() + 6) % 7; // segunda = 0
  d.setUTCDate(d.getUTCDate() - dow);
  return d.toISOString().slice(0, 10);
}

export type SemanaDePosts = { inicio: string | null; posts: Post[] };

/** Agrupa por semana (para a lista/calendário da semana). Posts sem data vão para o fim. */
export function agruparPorSemana(lista: Post[]): SemanaDePosts[] {
  const mapa = new Map<string, Post[]>();
  const semData: Post[] = [];
  for (const p of lista) {
    if (!p.dataPrevista) {
      semData.push(p);
      continue;
    }
    const k = inicioDaSemana(p.dataPrevista);
    mapa.set(k, [...(mapa.get(k) ?? []), p]);
  }
  const semanas: SemanaDePosts[] = [...mapa.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([inicio, ps]) => ({ inicio, posts: ps }));
  if (semData.length) semanas.push({ inicio: null, posts: semData });
  return semanas;
}

export type RespostaPost = { ok: true; empresaId: string } | { ok: false; motivo: "nao_encontrado" | "ja_respondido" | "texto_obrigatorio" };

/**
 * O cliente aprova ou pede ajuste. Registra quem e quando (post_comentarios).
 * A troca de status só acontece se o post ainda está "aguardando_aprovacao" — clique duplo não duplica.
 */
export async function responderPost(
  db: Db,
  actor: Actor,
  postId: string,
  acao: "aprovou" | "pediu_ajuste",
  texto: string | null
): Promise<RespostaPost> {
  const [p] = await db.select().from(posts).where(eq(posts.id, postId)).limit(1);
  if (!p) return { ok: false, motivo: "nao_encontrado" };
  await assertEmpresaAcesso(db, actor, p.empresaId); // lança AcessoNegadoError se não for da empresa
  const limpo = texto?.trim() || null;
  if (acao === "pediu_ajuste" && !limpo) return { ok: false, motivo: "texto_obrigatorio" };

  const novoStatus = acao === "aprovou" ? "aprovado" : "ajuste_pedido";
  const atualizados = await db
    .update(posts)
    .set({ status: novoStatus })
    .where(and(eq(posts.id, postId), eq(posts.status, "aguardando_aprovacao")))
    .returning({ id: posts.id });
  if (atualizados.length === 0) return { ok: false, motivo: "ja_respondido" };
  await db.insert(postComentarios).values({ postId, usuarioId: actor.id, texto: limpo, acao });
  return { ok: true, empresaId: p.empresaId };
}

/** Janela em que o cliente ainda pode desfazer a própria resposta. */
export const JANELA_DESFAZER_MIN = 15;

/**
 * Desfaz a última resposta do cliente (aprovação ou pedido de ajuste) e devolve o post para "aguardando aprovação".
 * Só vale dentro da janela e se a Ace ainda não andou com o post (agendou/publicou).
 */
export async function desfazerResposta(
  db: Db,
  actor: Actor,
  postId: string,
  agora: Date = new Date()
): Promise<{ ok: true; empresaId: string } | { ok: false; motivo: "nao_encontrado" | "fora_da_janela" }> {
  const [p] = await db.select().from(posts).where(eq(posts.id, postId)).limit(1);
  if (!p) return { ok: false, motivo: "nao_encontrado" };
  await assertEmpresaAcesso(db, actor, p.empresaId);
  const desde = new Date(agora.getTime() - JANELA_DESFAZER_MIN * 60_000);
  const [ultimo] = await db
    .select()
    .from(postComentarios)
    .where(and(eq(postComentarios.postId, postId), eq(postComentarios.usuarioId, actor.id), gte(postComentarios.criadoEm, desde)))
    .orderBy(desc(postComentarios.criadoEm))
    .limit(1);
  const statusEsperado = ultimo?.acao === "aprovou" ? "aprovado" : ultimo?.acao === "pediu_ajuste" ? "ajuste_pedido" : null;
  if (!ultimo || !statusEsperado) return { ok: false, motivo: "fora_da_janela" };
  const voltou = await db
    .update(posts)
    .set({ status: "aguardando_aprovacao" })
    .where(and(eq(posts.id, postId), eq(posts.status, statusEsperado)))
    .returning({ id: posts.id });
  if (voltou.length === 0) return { ok: false, motivo: "fora_da_janela" };
  await db.delete(postComentarios).where(eq(postComentarios.id, ultimo.id));
  return { ok: true, empresaId: p.empresaId };
}

/** Próximos posts já aprovados/agendados (agenda do Início). */
export async function listProximosPosts(db: Db, actor: Actor, empresaId: string, desdeISO: string, limite = 3): Promise<Post[]> {
  await assertEmpresaAcesso(db, actor, empresaId);
  return db
    .select()
    .from(posts)
    .where(and(eq(posts.empresaId, empresaId), inArray(posts.status, ["aprovado", "agendado"]), gte(posts.dataPrevista, desdeISO)))
    .orderBy(asc(posts.dataPrevista))
    .limit(limite);
}

export type ComentarioView = { id: string; acao: "aprovou" | "pediu_ajuste" | "comentou"; texto: string | null; criadoEm: Date; autor: string | null };

export async function getHistoricoDoPost(db: Db, actor: Actor, postId: string): Promise<ComentarioView[]> {
  const [p] = await db.select({ empresaId: posts.empresaId }).from(posts).where(eq(posts.id, postId)).limit(1);
  if (!p) return [];
  await assertEmpresaAcesso(db, actor, p.empresaId);
  const rows = await db
    .select({ id: postComentarios.id, acao: postComentarios.acao, texto: postComentarios.texto, criadoEm: postComentarios.criadoEm, nome: usuarios.name, email: usuarios.email })
    .from(postComentarios)
    .leftJoin(usuarios, eq(usuarios.id, postComentarios.usuarioId))
    .where(eq(postComentarios.postId, postId))
    .orderBy(desc(postComentarios.criadoEm));
  return rows.map((r) => ({ id: r.id, acao: r.acao, texto: r.texto, criadoEm: r.criadoEm, autor: r.nome ?? r.email ?? null }));
}

/** Avisos para o painel admin: posts com ajuste pedido e posts aprovados esperando agendar/publicar. */
export async function contarAvisosAdmin(db: Db, actor: Actor) {
  if (actor.papel !== "admin") throw new AcessoNegadoError();
  const rows = await db
    .select({ status: posts.status, id: posts.id })
    .from(posts)
    .where(inArray(posts.status, ["ajuste_pedido", "aprovado"]));
  const ajustes = rows.filter((r) => r.status === "ajuste_pedido").length;
  const aprovados = rows.filter((r) => r.status === "aprovado").length;
  return { ajustes, aprovados, total: ajustes + aprovados };
}

// ───────── metas ─────────

export async function getMetasDoMes(db: Db, actor: Actor, empresaId: string, competencia: string): Promise<MetaView[]> {
  await assertEmpresaAcesso(db, actor, empresaId);
  const [rows, ind, resumo] = await Promise.all([
    db.select().from(metas).where(and(eq(metas.empresaId, empresaId), eq(metas.competencia, competencia))),
    getIndicadores(db, actor, empresaId, competencia),
    getResumoDoMes(db, actor, empresaId, competencia),
  ]);
  const realizado = (i: MetaIndicador): number | null => {
    switch (i) {
      case "seguidores": return ind?.seguidores ?? null;
      case "avaliacoes_google": return ind?.avaliacoesGoogle ?? null;
      case "cliques_whatsapp": return ind?.cliquesWhatsapp ?? null;
      case "agendamentos": return ind?.agendamentos ?? null;
      case "alcance": return resumo.resumo.totalPosts > 0 ? resumo.resumo.totalAlcancado : null;
    }
  };
  return rows
    .sort((a, b) => METAS_ORDEM.indexOf(a.indicador) - METAS_ORDEM.indexOf(b.indicador))
    .map((m) => lerMeta(m.indicador, m.alvo, realizado(m.indicador)));
}

// ───────── relatório mensal ─────────

export async function getRelatorio(db: Db, actor: Actor, empresaId: string, competencia: string) {
  await assertEmpresaAcesso(db, actor, empresaId);
  const [empresa] = await db.select().from(empresas).where(eq(empresas.id, empresaId)).limit(1);
  const [plano, conteudo, campanhas, metasMes, ind, [rel]] = await Promise.all([
    getMeuPlano(db, actor, empresaId, competencia),
    getResumoDoMes(db, actor, empresaId, competencia),
    listCampanhas(db, actor, empresaId),
    getMetasDoMes(db, actor, empresaId, competencia),
    getIndicadores(db, actor, empresaId, competencia),
    db.select().from(relatorios).where(and(eq(relatorios.empresaId, empresaId), eq(relatorios.competencia, competencia))).limit(1),
  ]);
  return {
    empresa,
    plano,
    posts: conteudo.posts,
    resumo: conteudo.resumo,
    campanhas,
    metas: metasMes,
    indicadores: ind,
    comentario: rel?.comentario ?? null,
  };
}
