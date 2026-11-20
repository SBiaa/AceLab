/**
 * DAL da Fase 4: pedidos, arquivos da marca e linha do tempo.
 * Mesma regra: toda função recebe o `actor` e checa acesso à empresa no servidor.
 */
import { and, asc, desc, eq, isNull } from "drizzle-orm";
import type { Db } from "@/db";
import { arquivos, entregas, pedidos, posts, type Arquivo, type ArquivoCategoria, type Pedido } from "@/db/schema";
import { hojeISO } from "@/lib/format";
import { ARQUIVO_CATEGORIAS } from "@/lib/pedidos";
import { AcessoNegadoError, assertEmpresaAcesso, type Actor } from "./dal";

// ───────── pedidos ─────────

export type NovoPedido = { tipo: "arte" | "duvida" | "outro"; titulo: string; descricao: string | null };

export async function criarPedido(db: Db, actor: Actor, empresaId: string, dados: NovoPedido): Promise<Pedido> {
  await assertEmpresaAcesso(db, actor, empresaId);
  const [p] = await db
    .insert(pedidos)
    .values({
      empresaId,
      usuarioId: actor.id,
      tipo: dados.tipo,
      titulo: dados.titulo.trim().slice(0, 160),
      descricao: dados.descricao?.trim().slice(0, 3000) || null,
    })
    .returning();
  return p;
}

export async function listPedidos(db: Db, actor: Actor, empresaId: string): Promise<Pedido[]> {
  await assertEmpresaAcesso(db, actor, empresaId);
  return db.select().from(pedidos).where(eq(pedidos.empresaId, empresaId)).orderBy(desc(pedidos.criadoEm));
}

/** Pedidos ainda sem resposta (contador do menu do admin). */
export async function contarPedidosSemResposta(db: Db, actor: Actor): Promise<number> {
  if (actor.papel !== "admin") throw new AcessoNegadoError();
  const rows = await db.select({ id: pedidos.id }).from(pedidos).where(and(isNull(pedidos.respondidoEm), eq(pedidos.status, "aberto")));
  return rows.length;
}

// ───────── arquivos da marca ─────────

export async function listArquivos(db: Db, actor: Actor, empresaId: string): Promise<Arquivo[]> {
  await assertEmpresaAcesso(db, actor, empresaId);
  return db.select().from(arquivos).where(eq(arquivos.empresaId, empresaId)).orderBy(asc(arquivos.nome));
}

export function agruparArquivos(lista: Arquivo[]): { categoria: ArquivoCategoria; arquivos: Arquivo[] }[] {
  return ARQUIVO_CATEGORIAS.map((categoria) => ({ categoria, arquivos: lista.filter((a) => a.categoria === categoria) })).filter(
    (g) => g.arquivos.length > 0
  );
}

// ───────── linha do tempo "o que a Ace fez" ─────────

export type EventoTempo = {
  id: string;
  /** data civil (America/Sao_Paulo), YYYY-MM-DD */
  data: string;
  origem: "post" | "entrega" | "pedido";
  titulo: string;
  descricao: string | null;
  link: string | null;
};

/** Junta posts publicados, entregas manuais e pedidos concluídos, do mais recente para o mais antigo. */
export function montarLinhaDoTempo(
  postsPublicados: { id: string; titulo: string | null; tipo: string; dataPublicada: string | null; link: string | null }[],
  entregasLista: { id: string; data: string; titulo: string; descricao: string | null; link: string | null }[],
  pedidosConcluidos: { id: string; titulo: string; concluidoEm: Date | null; resposta: string | null }[]
): EventoTempo[] {
  const nomeTipo: Record<string, string> = { feed: "Post", carrossel: "Carrossel", reels: "Reels", story: "Story", video: "Vídeo" };
  const eventos: EventoTempo[] = [
    ...postsPublicados
      .filter((p) => p.dataPublicada)
      .map((p) => ({
        id: `post-${p.id}`,
        data: p.dataPublicada as string,
        origem: "post" as const,
        titulo: `${nomeTipo[p.tipo] ?? "Post"} publicado${p.titulo ? `: ${p.titulo}` : ""}`,
        descricao: null,
        link: p.link,
      })),
    ...entregasLista.map((e) => ({ id: `entrega-${e.id}`, data: e.data, origem: "entrega" as const, titulo: e.titulo, descricao: e.descricao, link: e.link })),
    ...pedidosConcluidos
      .filter((p) => p.concluidoEm)
      .map((p) => ({
        id: `pedido-${p.id}`,
        data: hojeISO(p.concluidoEm as Date),
        origem: "pedido" as const,
        titulo: `Pedido concluído: ${p.titulo}`,
        descricao: p.resposta,
        link: null,
      })),
  ];
  return eventos.sort((a, b) => b.data.localeCompare(a.data) || a.id.localeCompare(b.id));
}

export async function getLinhaDoTempo(db: Db, actor: Actor, empresaId: string): Promise<EventoTempo[]> {
  await assertEmpresaAcesso(db, actor, empresaId);
  const [ps, es, pd] = await Promise.all([
    db
      .select({ id: posts.id, titulo: posts.titulo, tipo: posts.tipo, dataPublicada: posts.dataPublicada, link: posts.link })
      .from(posts)
      .where(and(eq(posts.empresaId, empresaId), eq(posts.status, "publicado"))),
    db.select().from(entregas).where(eq(entregas.empresaId, empresaId)),
    db.select().from(pedidos).where(and(eq(pedidos.empresaId, empresaId), eq(pedidos.status, "concluido"))),
  ]);
  return montarLinhaDoTempo(ps, es, pd);
}
