/**
 * Camada de acesso a dados (DAL).
 *
 * REGRA: toda consulta de dados de empresa passa por aqui e recebe o `actor`
 * (usuário vindo da sessão no servidor). Cliente só enxerga empresas às quais está
 * vinculado; admin enxerga tudo. Páginas e Server Actions NUNCA consultam tabelas
 * de empresa diretamente.
 */
import { and, asc, count, desc, eq, gte, inArray, lt } from "drizzle-orm";
import type { Db } from "@/db";
import {
  assinaturaExtras,
  assinaturas,
  empresaUsuarios,
  empresas,
  faturas,
  planoItens,
  planos,
  posts,
  type Papel,
  type PlanoItemTipo,
  type PostTipo,
} from "@/db/schema";
import { hojeISO } from "@/lib/format";

export type Actor = { id: string; papel: Papel };

export class AcessoNegadoError extends Error {
  constructor() {
    super("Acesso negado");
    this.name = "AcessoNegadoError";
  }
}

export async function assertEmpresaAcesso(db: Db, actor: Actor, empresaId: string): Promise<void> {
  if (actor.papel === "admin") return;
  if (actor.papel !== "cliente") throw new AcessoNegadoError();
  const rows = await db
    .select({ e: empresaUsuarios.empresaId })
    .from(empresaUsuarios)
    .where(and(eq(empresaUsuarios.empresaId, empresaId), eq(empresaUsuarios.usuarioId, actor.id)))
    .limit(1);
  if (rows.length === 0) throw new AcessoNegadoError();
}

export async function listEmpresasDoUsuario(db: Db, actor: Actor) {
  if (actor.papel === "admin") {
    return db.select().from(empresas).orderBy(asc(empresas.nome));
  }
  if (actor.papel !== "cliente") return [];
  return db
    .select({ id: empresas.id, nome: empresas.nome, segmento: empresas.segmento, instagram: empresas.instagram,
      googleUrl: empresas.googleUrl, whatsapp: empresas.whatsapp, logoUrl: empresas.logoUrl,
      status: empresas.status, criadoEm: empresas.criadoEm })
    .from(empresaUsuarios)
    .innerJoin(empresas, eq(empresas.id, empresaUsuarios.empresaId))
    .where(eq(empresaUsuarios.usuarioId, actor.id))
    .orderBy(asc(empresas.nome));
}

export async function getEmpresa(db: Db, actor: Actor, empresaId: string) {
  await assertEmpresaAcesso(db, actor, empresaId);
  const [e] = await db.select().from(empresas).where(eq(empresas.id, empresaId)).limit(1);
  return e ?? null;
}

/** Assinatura "vigente" da empresa: a mais recente que não esteja encerrada. */
export async function getAssinaturaVigente(db: Db, actor: Actor, empresaId: string) {
  await assertEmpresaAcesso(db, actor, empresaId);
  const [a] = await db
    .select()
    .from(assinaturas)
    .where(and(eq(assinaturas.empresaId, empresaId), inArray(assinaturas.status, ["ativa", "teste", "pausada"])))
    .orderBy(desc(assinaturas.inicio))
    .limit(1);
  return a ?? null;
}

export type ItemComUso = {
  tipo: PlanoItemTipo;
  descricao: string | null;
  /** null = sem limite / não contável */
  quantidade: number | null;
  usado: number;
  /** true = o uso é contado automaticamente (posts publicados); false = só "incluso", sem barra de progresso */
  acompanhado: boolean;
  extra: boolean;
};

export type MeuPlano = {
  empresaId: string;
  assinatura: NonNullable<Awaited<ReturnType<typeof getAssinaturaVigente>>>;
  plano: { id: string; nome: string; descricao: string | null } | null;
  itens: ItemComUso[];
};

/** Itens do plano cujo uso sai dos posts publicados (os demais, como relatório e reunião, não têm contagem). */
export const TIPOS_DE_POST: ReadonlySet<PlanoItemTipo> = new Set<PlanoItemTipo>(["post_feed", "story", "reels", "video_curto"]);

/** Qual item do plano cada tipo de post consome. */
export function itemDoPost(tipo: PostTipo): PlanoItemTipo {
  switch (tipo) {
    case "feed":
    case "carrossel":
      return "post_feed";
    case "story":
      return "story";
    case "reels":
      return "reels";
    case "video":
      return "video_curto";
  }
}

/** Primeiro dia do mês seguinte a uma competência (YYYY-MM-01). */
export function proximoMes(competencia: string): string {
  const [y, m] = competencia.split("-").map(Number);
  return new Date(Date.UTC(y, m, 1)).toISOString().slice(0, 10);
}

/** Uso do mês por item do plano: posts PUBLICADOS na competência, agrupados por tipo. */
export async function usoDoMes(db: Db, empresaId: string, competencia: string): Promise<Map<PlanoItemTipo, number>> {
  const rows = await db
    .select({ tipo: posts.tipo, n: count() })
    .from(posts)
    .where(
      and(
        eq(posts.empresaId, empresaId),
        eq(posts.status, "publicado"),
        gte(posts.dataPublicada, competencia),
        lt(posts.dataPublicada, proximoMes(competencia))
      )
    )
    .groupBy(posts.tipo);
  const m = new Map<PlanoItemTipo, number>();
  for (const r of rows) {
    const item = itemDoPost(r.tipo);
    m.set(item, (m.get(item) ?? 0) + Number(r.n));
  }
  return m;
}

export async function getMeuPlano(db: Db, actor: Actor, empresaId: string, competencia: string): Promise<MeuPlano | null> {
  const assinatura = await getAssinaturaVigente(db, actor, empresaId);
  if (!assinatura) return null;

  const plano = assinatura.planoId
    ? ((await db.select({ id: planos.id, nome: planos.nome, descricao: planos.descricao }).from(planos).where(eq(planos.id, assinatura.planoId)).limit(1))[0] ?? null)
    : null;
  const [base, extras, uso] = await Promise.all([
    assinatura.planoId ? db.select().from(planoItens).where(eq(planoItens.planoId, assinatura.planoId)) : Promise.resolve([]),
    db.select().from(assinaturaExtras).where(eq(assinaturaExtras.assinaturaId, assinatura.id)),
    usoDoMes(db, empresaId, competencia),
  ]);

  const itens: ItemComUso[] = [
    ...base.map((i) => ({ tipo: i.tipo, descricao: i.descricao, quantidade: i.quantidadeMes, usado: uso.get(i.tipo) ?? 0, extra: false, acompanhado: TIPOS_DE_POST.has(i.tipo) })),
    ...extras.map((x) => ({ tipo: x.tipo, descricao: x.descricao, quantidade: x.quantidade, usado: uso.get(x.tipo) ?? 0, extra: true, acompanhado: TIPOS_DE_POST.has(x.tipo) })),
  ];
  return { empresaId, assinatura, plano, itens };
}

/** Catálogo público de planos: tipos que os planos ativos oferecem e que não estão no plano da empresa. */
export async function getItensForaDoPlano(db: Db, tiposIncluidos: PlanoItemTipo[]) {
  const rows = await db
    .select({ tipo: planoItens.tipo, plano: planos.nome, ordem: planos.ordem })
    .from(planoItens)
    .innerJoin(planos, eq(planos.id, planoItens.planoId))
    .where(eq(planos.ativo, true))
    .orderBy(asc(planos.ordem));
  const vistos = new Map<PlanoItemTipo, string>();
  for (const r of rows) {
    if (tiposIncluidos.includes(r.tipo)) continue;
    if (!vistos.has(r.tipo)) vistos.set(r.tipo, r.plano); // plano mais barato que oferece o item
  }
  return [...vistos].map(([tipo, planoNome]) => ({ tipo, planoNome }));
}

export type FaturaView = {
  id: string;
  competencia: string;
  descricao: string;
  valorCentavos: number;
  vencimento: string;
  /** "atrasada" é derivado (vencimento < hoje e pendente) */
  status: "pendente" | "paga" | "atrasada" | "cancelada";
  pagoEm: Date | null;
  pixCopiaCola: string | null;
  comprovanteUrl: string | null;
};

export function statusDaFatura(f: { status: "pendente" | "paga" | "cancelada"; vencimento: string }, hoje = hojeISO()): FaturaView["status"] {
  return f.status === "pendente" && f.vencimento < hoje ? "atrasada" : f.status;
}

export async function listFaturasDaEmpresa(db: Db, actor: Actor, empresaId: string): Promise<FaturaView[]> {
  await assertEmpresaAcesso(db, actor, empresaId);
  const rows = await db
    .select({ f: faturas })
    .from(faturas)
    .innerJoin(assinaturas, eq(assinaturas.id, faturas.assinaturaId))
    .where(eq(assinaturas.empresaId, empresaId))
    .orderBy(desc(faturas.competencia));
  const hoje = hojeISO();
  return rows.map(({ f }) => ({
    id: f.id,
    competencia: f.competencia,
    descricao: f.descricao,
    valorCentavos: f.valorCentavos,
    vencimento: f.vencimento,
    status: statusDaFatura(f, hoje),
    pagoEm: f.pagoEm,
    pixCopiaCola: f.pixCopiaCola,
    comprovanteUrl: f.comprovanteUrl,
  }));
}

export async function getContratoUrl(db: Db, actor: Actor, empresaId: string): Promise<string | null> {
  const a = await getAssinaturaVigente(db, actor, empresaId);
  return a?.contratoUrl ?? null;
}

/** Próxima fatura em aberto (a de vencimento mais próximo, atrasadas primeiro). */
export function proximaFatura(lista: FaturaView[]): FaturaView | null {
  const abertas = lista.filter((f) => f.status === "pendente" || f.status === "atrasada");
  abertas.sort((a, b) => a.vencimento.localeCompare(b.vencimento));
  return abertas[0] ?? null;
}

