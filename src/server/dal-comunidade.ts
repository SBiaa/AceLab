/**
 * DAL da comunidade de membros. Qualquer usuário logado é membro.
 * Regras:
 * - Tópico de membro nasce "pendente" e só aparece para os outros depois que o admin aprova.
 *   Tópico criado pelo admin já nasce publicado.
 * - Votar, publicar e comentar exigem perfil preenchido (com aceite do uso das tags).
 * - Votos individuais nunca saem daqui: só contagens agregadas, e um recorte filtrado
 *   com menos de MIN_AMOSTRA votos não mostra percentuais.
 * - neon-http não tem transação: mudanças de estado usam update guardado (where status = X returning).
 */
import { and, arrayContains, asc, count, desc, eq, inArray, isNull, or, sql, type SQL } from "drizzle-orm";
import type { Db } from "@/db";
import {
  comunidadeComentarios,
  comunidadeOpcoes,
  comunidadeTopicos,
  comunidadeVotos,
  perfisMembro,
  usuarios,
  type ComunidadeOpcao,
  type ComunidadeTopico,
  type FaixaFaturamento,
  type PerfilMembro,
  type TempoMercado,
  type VotoPosicao,
} from "@/db/schema";
import { MIN_AMOSTRA } from "@/lib/comunidade-tags";
import { AcessoNegadoError, type Actor } from "./dal";

export class PerfilIncompletoError extends Error {
  constructor() {
    super("Complete seu perfil da comunidade primeiro.");
  }
}

export class ComunidadeInvalidoError extends Error {}

function assertAdmin(actor: Actor) {
  if (actor.papel !== "admin") throw new AcessoNegadoError();
}

// ───────── perfil ─────────

export async function getPerfil(db: Db, actor: Actor): Promise<PerfilMembro | null> {
  const [p] = await db.select().from(perfisMembro).where(eq(perfisMembro.usuarioId, actor.id)).limit(1);
  return p ?? null;
}

/** Devolve o perfil ou lança PerfilIncompletoError. Admin pode agir sem perfil (publica como "Equipe Ace"). */
export async function exigirPerfil(db: Db, actor: Actor): Promise<PerfilMembro | null> {
  const p = await getPerfil(db, actor);
  if (!p && actor.papel !== "admin") throw new PerfilIncompletoError();
  return p;
}

export type DadosPerfil = {
  apelido: string;
  nomeNegocio: string | null;
  ramo: string;
  tempoMercado: TempoMercado;
  faturamento: FaixaFaturamento;
  canais: string[];
  uf: string | null;
};

export async function salvarPerfil(db: Db, actor: Actor, d: DadosPerfil, agora = new Date()): Promise<PerfilMembro> {
  const valores = { ...d, atualizadoEm: agora };
  const [p] = await db
    .insert(perfisMembro)
    .values({ usuarioId: actor.id, consentiuEm: agora, ...valores })
    .onConflictDoUpdate({ target: perfisMembro.usuarioId, set: valores })
    .returning();
  return p;
}

// ───────── tópicos ─────────

export type NovoTopico = {
  tipo: ComunidadeTopico["tipo"];
  titulo: string;
  texto: string | null;
  ramo: string | null;
  opcoes: string[];
};

export async function criarTopico(db: Db, actor: Actor, t: NovoTopico, agora = new Date()): Promise<ComunidadeTopico> {
  await exigirPerfil(db, actor);
  const opcoes = t.opcoes.map((o) => o.trim()).filter(Boolean);
  if (t.tipo === "enquete" && (opcoes.length < 2 || opcoes.length > 6)) {
    throw new ComunidadeInvalidoError("Uma enquete precisa de 2 a 6 opções.");
  }
  const admin = actor.papel === "admin";
  const [topico] = await db
    .insert(comunidadeTopicos)
    .values({
      autorId: actor.id,
      tipo: t.tipo,
      titulo: t.titulo,
      texto: t.texto,
      ramo: t.ramo,
      status: admin ? "publicado" : "pendente",
      publicadoEm: admin ? agora : null,
      moderadoPor: admin ? actor.id : null,
    })
    .returning();
  if (t.tipo === "enquete") {
    try {
      await db.insert(comunidadeOpcoes).values(opcoes.map((texto, ordem) => ({ topicoId: topico.id, texto, ordem })));
    } catch (e) {
      await db.delete(comunidadeTopicos).where(eq(comunidadeTopicos.id, topico.id)); // sem transação: desfaz à mão
      throw e;
    }
  }
  return topico;
}

export type TopicoResumo = ComunidadeTopico & {
  autor: string;
  autorRamo: string | null;
  votos: number;
  comentarios: number;
};

async function anexarContagens(
  db: Db,
  linhas: { t: ComunidadeTopico; apelido: string | null; ramoAutor: string | null; papelAutor: string | null }[]
): Promise<TopicoResumo[]> {
  const ids = linhas.map((l) => l.t.id);
  if (ids.length === 0) return [];
  const [votos, coments] = await Promise.all([
    db
      .select({ id: comunidadeVotos.topicoId, n: count() })
      .from(comunidadeVotos)
      .where(inArray(comunidadeVotos.topicoId, ids))
      .groupBy(comunidadeVotos.topicoId),
    db
      .select({ id: comunidadeComentarios.topicoId, n: count() })
      .from(comunidadeComentarios)
      .where(and(inArray(comunidadeComentarios.topicoId, ids), eq(comunidadeComentarios.status, "publicado")))
      .groupBy(comunidadeComentarios.topicoId),
  ]);
  const nv = new Map(votos.map((v) => [v.id, Number(v.n)]));
  const nc = new Map(coments.map((c) => [c.id, Number(c.n)]));
  return linhas.map((l) => ({
    ...l.t,
    autor: nomeAutor(l.apelido, l.papelAutor),
    autorRamo: l.ramoAutor,
    votos: nv.get(l.t.id) ?? 0,
    comentarios: nc.get(l.t.id) ?? 0,
  }));
}

function nomeAutor(apelido: string | null, papel: string | null) {
  if (papel === "admin") return apelido ? `${apelido} · Equipe Ace` : "Equipe Ace";
  return apelido ?? "Membro";
}

function selecaoTopico(db: Db) {
  return db
    .select({ t: comunidadeTopicos, apelido: perfisMembro.apelido, ramoAutor: perfisMembro.ramo, papelAutor: usuarios.papel })
    .from(comunidadeTopicos)
    .leftJoin(perfisMembro, eq(perfisMembro.usuarioId, comunidadeTopicos.autorId))
    .leftJoin(usuarios, eq(usuarios.id, comunidadeTopicos.autorId));
}

export const POR_PAGINA = 20;

/** Feed: só publicados. Filtro por ramo inclui tópicos "de todos os ramos" (ramo nulo). */
export async function listTopicos(
  db: Db,
  _actor: Actor,
  f: { ramo?: string | null; tipo?: ComunidadeTopico["tipo"] | null; pagina?: number } = {}
): Promise<TopicoResumo[]> {
  const conds: SQL[] = [eq(comunidadeTopicos.status, "publicado")];
  if (f.ramo) conds.push(or(eq(comunidadeTopicos.ramo, f.ramo), isNull(comunidadeTopicos.ramo))!);
  if (f.tipo) conds.push(eq(comunidadeTopicos.tipo, f.tipo));
  const pagina = Math.max(1, f.pagina ?? 1);
  const linhas = await selecaoTopico(db)
    .where(and(...conds))
    .orderBy(desc(comunidadeTopicos.publicadoEm))
    .limit(POR_PAGINA)
    .offset((pagina - 1) * POR_PAGINA);
  return anexarContagens(db, linhas);
}

export async function listMeusTopicos(db: Db, actor: Actor): Promise<TopicoResumo[]> {
  const linhas = await selecaoTopico(db)
    .where(eq(comunidadeTopicos.autorId, actor.id))
    .orderBy(desc(comunidadeTopicos.criadoEm))
    .limit(50);
  return anexarContagens(db, linhas);
}

export type TopicoDetalhe = TopicoResumo & { opcoes: ComunidadeOpcao[]; meuVoto: { opcaoId: string | null; posicao: VotoPosicao | null } | null };

/** Publicado: todos veem. Pendente/recusado/arquivado: só o autor e o admin. */
export async function getTopico(db: Db, actor: Actor, id: string): Promise<TopicoDetalhe | null> {
  const [linha] = await selecaoTopico(db).where(eq(comunidadeTopicos.id, id)).limit(1);
  if (!linha) return null;
  if (linha.t.status !== "publicado" && actor.papel !== "admin" && linha.t.autorId !== actor.id) return null;
  const [[resumo], opcoes, [voto]] = await Promise.all([
    anexarContagens(db, [linha]),
    db.select().from(comunidadeOpcoes).where(eq(comunidadeOpcoes.topicoId, id)).orderBy(asc(comunidadeOpcoes.ordem)),
    db
      .select({ opcaoId: comunidadeVotos.opcaoId, posicao: comunidadeVotos.posicao })
      .from(comunidadeVotos)
      .where(and(eq(comunidadeVotos.topicoId, id), eq(comunidadeVotos.usuarioId, actor.id)))
      .limit(1),
  ]);
  return { ...resumo, opcoes, meuVoto: voto ?? null };
}

// ───────── votos ─────────

export type Voto = { opcaoId: string } | { posicao: VotoPosicao };

/** Um voto por pessoa; votar de novo troca o voto. */
export async function votar(db: Db, actor: Actor, topicoId: string, v: Voto, agora = new Date()): Promise<void> {
  await exigirPerfil(db, actor);
  const [t] = await db.select().from(comunidadeTopicos).where(eq(comunidadeTopicos.id, topicoId)).limit(1);
  if (!t || t.status !== "publicado") throw new AcessoNegadoError();
  let valores: { opcaoId: string | null; posicao: VotoPosicao | null };
  if (t.tipo === "enquete") {
    if (!("opcaoId" in v)) throw new ComunidadeInvalidoError("Escolha uma das opções.");
    const [op] = await db
      .select({ id: comunidadeOpcoes.id })
      .from(comunidadeOpcoes)
      .where(and(eq(comunidadeOpcoes.id, v.opcaoId), eq(comunidadeOpcoes.topicoId, topicoId)))
      .limit(1);
    if (!op) throw new ComunidadeInvalidoError("Essa opção não é desta enquete.");
    valores = { opcaoId: op.id, posicao: null };
  } else {
    if (!("posicao" in v)) throw new ComunidadeInvalidoError("Diga se na sua também.");
    valores = { opcaoId: null, posicao: v.posicao };
  }
  await db
    .insert(comunidadeVotos)
    .values({ topicoId, usuarioId: actor.id, criadoEm: agora, ...valores })
    .onConflictDoUpdate({ target: [comunidadeVotos.topicoId, comunidadeVotos.usuarioId], set: { ...valores, criadoEm: agora } });
}

// ───────── resultado agregado ─────────

export type FiltroResultado = {
  parecidos?: boolean;
  ramo?: string | null;
  tempo?: TempoMercado | null;
  faturamento?: FaixaFaturamento | null;
  canal?: string | null;
};

export type Resultado = {
  totalGeral: number;
  /** votos no recorte filtrado */
  total: number;
  /** false quando o recorte tem menos de MIN_AMOSTRA votos: a tela não mostra percentuais */
  suficiente: boolean;
  /** chave = opcaoId (enquete) ou posição (relato); valores só vêm quando `suficiente` */
  contagens: Record<string, number>;
  /** filtro aplicado de fato (o "parecidos comigo" vira ramo/faturamento do perfil) */
  aplicado: FiltroResultado;
};

export async function resultadoTopico(db: Db, actor: Actor, topicoId: string, f: FiltroResultado = {}): Promise<Resultado | null> {
  const t = await getTopico(db, actor, topicoId);
  if (!t) return null;

  const aplicado: FiltroResultado = { ramo: f.ramo, tempo: f.tempo, faturamento: f.faturamento, canal: f.canal };
  if (f.parecidos) {
    const meu = await getPerfil(db, actor);
    if (meu) {
      aplicado.ramo = meu.ramo;
      aplicado.faturamento = meu.faturamento === "prefiro_nao" ? null : meu.faturamento;
      aplicado.parecidos = true;
    }
  }

  const conds: SQL[] = [eq(comunidadeVotos.topicoId, topicoId)];
  if (aplicado.ramo) conds.push(eq(perfisMembro.ramo, aplicado.ramo));
  if (aplicado.tempo) conds.push(eq(perfisMembro.tempoMercado, aplicado.tempo));
  if (aplicado.faturamento) conds.push(eq(perfisMembro.faturamento, aplicado.faturamento));
  if (aplicado.canal) conds.push(arrayContains(perfisMembro.canais, [aplicado.canal]));
  const chave = t.tipo === "enquete" ? comunidadeVotos.opcaoId : comunidadeVotos.posicao;

  const [linhas, [{ n: totalGeral }]] = await Promise.all([
    db
      .select({ k: sql<string>`${chave}::text`, n: count() })
      .from(comunidadeVotos)
      .leftJoin(perfisMembro, eq(perfisMembro.usuarioId, comunidadeVotos.usuarioId))
      .where(and(...conds))
      .groupBy(chave),
    db.select({ n: count() }).from(comunidadeVotos).where(eq(comunidadeVotos.topicoId, topicoId)),
  ]);
  const total = linhas.reduce((s, l) => s + Number(l.n), 0);
  const suficiente = total >= MIN_AMOSTRA;
  return {
    totalGeral: Number(totalGeral),
    total,
    suficiente,
    contagens: suficiente ? Object.fromEntries(linhas.map((l) => [l.k, Number(l.n)])) : {},
    aplicado,
  };
}

// ───────── comentários ─────────

export type ComentarioView = {
  id: string;
  texto: string;
  status: "publicado" | "oculto";
  criadoEm: Date;
  autor: string;
  autorRamo: string | null;
  meu: boolean;
};

export async function comentar(db: Db, actor: Actor, topicoId: string, texto: string) {
  await exigirPerfil(db, actor);
  const [t] = await db
    .select({ status: comunidadeTopicos.status })
    .from(comunidadeTopicos)
    .where(eq(comunidadeTopicos.id, topicoId))
    .limit(1);
  if (!t || t.status !== "publicado") throw new AcessoNegadoError();
  const [c] = await db.insert(comunidadeComentarios).values({ topicoId, autorId: actor.id, texto }).returning();
  return c;
}

/** Ocultos só aparecem para o admin. */
export async function listComentarios(db: Db, actor: Actor, topicoId: string): Promise<ComentarioView[]> {
  const t = await getTopico(db, actor, topicoId);
  if (!t) return [];
  const conds: SQL[] = [eq(comunidadeComentarios.topicoId, topicoId)];
  if (actor.papel !== "admin") conds.push(eq(comunidadeComentarios.status, "publicado"));
  const linhas = await db
    .select({ c: comunidadeComentarios, apelido: perfisMembro.apelido, ramo: perfisMembro.ramo, papel: usuarios.papel })
    .from(comunidadeComentarios)
    .leftJoin(perfisMembro, eq(perfisMembro.usuarioId, comunidadeComentarios.autorId))
    .leftJoin(usuarios, eq(usuarios.id, comunidadeComentarios.autorId))
    .where(and(...conds))
    .orderBy(asc(comunidadeComentarios.criadoEm));
  return linhas.map((l) => ({
    id: l.c.id,
    texto: l.c.texto,
    status: l.c.status,
    criadoEm: l.c.criadoEm,
    autor: nomeAutor(l.apelido, l.papel),
    autorRamo: l.ramo,
    meu: l.c.autorId === actor.id,
  }));
}

export async function moderarComentario(db: Db, actor: Actor, id: string, status: "publicado" | "oculto") {
  assertAdmin(actor);
  const [c] = await db.update(comunidadeComentarios).set({ status }).where(eq(comunidadeComentarios.id, id)).returning();
  return c ?? null;
}

/** O autor pode apagar o próprio comentário; o admin, qualquer um. */
export async function apagarComentario(db: Db, actor: Actor, id: string) {
  const cond =
    actor.papel === "admin"
      ? eq(comunidadeComentarios.id, id)
      : and(eq(comunidadeComentarios.id, id), eq(comunidadeComentarios.autorId, actor.id));
  const [c] = await db.delete(comunidadeComentarios).where(cond).returning({ id: comunidadeComentarios.id });
  if (!c) throw new AcessoNegadoError();
}

export async function listComentariosRecentes(db: Db, actor: Actor, limite = 30) {
  assertAdmin(actor);
  return db
    .select({
      id: comunidadeComentarios.id,
      texto: comunidadeComentarios.texto,
      status: comunidadeComentarios.status,
      criadoEm: comunidadeComentarios.criadoEm,
      topicoId: comunidadeComentarios.topicoId,
      topicoTitulo: comunidadeTopicos.titulo,
      apelido: perfisMembro.apelido,
    })
    .from(comunidadeComentarios)
    .innerJoin(comunidadeTopicos, eq(comunidadeTopicos.id, comunidadeComentarios.topicoId))
    .leftJoin(perfisMembro, eq(perfisMembro.usuarioId, comunidadeComentarios.autorId))
    .orderBy(desc(comunidadeComentarios.criadoEm))
    .limit(limite);
}

// ───────── moderação ─────────

export async function listPendentes(db: Db, actor: Actor) {
  assertAdmin(actor);
  const linhas = await selecaoTopico(db)
    .where(eq(comunidadeTopicos.status, "pendente"))
    .orderBy(asc(comunidadeTopicos.criadoEm));
  const resumos = await anexarContagens(db, linhas);
  const ids = resumos.filter((r) => r.tipo === "enquete").map((r) => r.id);
  const opcoes = ids.length
    ? await db.select().from(comunidadeOpcoes).where(inArray(comunidadeOpcoes.topicoId, ids)).orderBy(asc(comunidadeOpcoes.ordem))
    : [];
  return resumos.map((r) => ({ ...r, opcoes: opcoes.filter((o) => o.topicoId === r.id) }));
}

export async function listPublicadosAdmin(db: Db, actor: Actor) {
  assertAdmin(actor);
  const linhas = await selecaoTopico(db)
    .where(inArray(comunidadeTopicos.status, ["publicado", "arquivado"]))
    .orderBy(desc(comunidadeTopicos.criadoEm))
    .limit(50);
  return anexarContagens(db, linhas);
}

/** Aprova ou recusa um pendente. Devolve null se já tinha sido moderado (clique duplo, outra aba). */
export async function moderarTopico(
  db: Db,
  actor: Actor,
  id: string,
  decisao: { aprovar: true } | { aprovar: false; motivo: string },
  agora = new Date()
) {
  assertAdmin(actor);
  const set = decisao.aprovar
    ? { status: "publicado" as const, publicadoEm: agora, moderadoPor: actor.id, motivoRecusa: null }
    : { status: "recusado" as const, moderadoPor: actor.id, motivoRecusa: decisao.motivo };
  const [t] = await db
    .update(comunidadeTopicos)
    .set(set)
    .where(and(eq(comunidadeTopicos.id, id), eq(comunidadeTopicos.status, "pendente")))
    .returning();
  return t ?? null;
}

/** Arquiva (some do feed, votos ficam guardados) ou reabre. */
export async function arquivarTopico(db: Db, actor: Actor, id: string, arquivar: boolean) {
  assertAdmin(actor);
  const [t] = await db
    .update(comunidadeTopicos)
    .set({ status: arquivar ? "arquivado" : "publicado" })
    .where(and(eq(comunidadeTopicos.id, id), eq(comunidadeTopicos.status, arquivar ? "publicado" : "arquivado")))
    .returning();
  return t ?? null;
}

export async function contarPendentesComunidade(db: Db, actor: Actor): Promise<number> {
  if (actor.papel !== "admin") return 0;
  const [{ n }] = await db.select({ n: count() }).from(comunidadeTopicos).where(eq(comunidadeTopicos.status, "pendente"));
  return Number(n);
}
