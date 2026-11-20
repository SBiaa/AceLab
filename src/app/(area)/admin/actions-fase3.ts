"use server";

/** Server Actions da Fase 3 (admin): reenviar para aprovação, metas e comentário do relatório. */
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { getOrm } from "@/db";
import { metaIndicadorEnum, metas, posts, relatorios } from "@/db/schema";
import { requireAdmin } from "@/server/session";

function voltar(path: string, tipo: "ok" | "erro", msg: string): never {
  redirect(`${path}${path.includes("?") ? "&" : "?"}${tipo}=${encodeURIComponent(msg)}`);
}
const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const uuid = z.string().uuid();

/** Rascunho ou ajuste pedido → volta para a fila de aprovação do cliente. */
export async function enviarParaAprovacao(fd: FormData) {
  await requireAdmin();
  const id = uuid.parse(str(fd, "id"));
  const back = str(fd, "voltar").startsWith("/admin") ? str(fd, "voltar") : "/admin/aprovacoes";
  const r = await getOrm()
    .update(posts)
    .set({ status: "aguardando_aprovacao" })
    .where(and(eq(posts.id, id), inArray(posts.status, ["rascunho", "ajuste_pedido"])))
    .returning({ id: posts.id });
  revalidatePath("/admin", "layout");
  revalidatePath("/cliente", "layout");
  voltar(back, r.length ? "ok" : "erro", r.length ? "Enviado para aprovação do cliente" : "Esse post não está em rascunho nem com ajuste pedido.");
}

/** Aprovado → agendado (ou direto publicado, informando a data). */
export async function marcarAgendado(fd: FormData) {
  await requireAdmin();
  const id = uuid.parse(str(fd, "id"));
  const r = await getOrm()
    .update(posts)
    .set({ status: "agendado" })
    .where(and(eq(posts.id, id), eq(posts.status, "aprovado")))
    .returning({ id: posts.id });
  revalidatePath("/admin", "layout");
  voltar("/admin/aprovacoes", r.length ? "ok" : "erro", r.length ? "Marcado como agendado" : "Esse post não está aprovado.");
}

// ───────── metas ─────────

/** Campos `alvo__<indicador>`: preenchido = define/atualiza; vazio = remove a meta. */
export async function salvarMetas(fd: FormData) {
  await requireAdmin();
  const empresaId = uuid.parse(str(fd, "empresaId"));
  const mes = str(fd, "mes");
  if (!/^\d{4}-\d{2}$/.test(mes)) voltar("/admin/metas", "erro", "Escolha o mês");
  const back = `/admin/metas?empresa=${empresaId}&mes=${mes}`;
  const competencia = `${mes}-01`;
  const db = getOrm();
  for (const indicador of metaIndicadorEnum.enumValues) {
    const v = str(fd, `alvo__${indicador}`);
    if (v === "") {
      await db.delete(metas).where(and(eq(metas.empresaId, empresaId), eq(metas.competencia, competencia), eq(metas.indicador, indicador)));
      continue;
    }
    const alvo = Number(v.replace(/\./g, ""));
    if (!Number.isInteger(alvo) || alvo < 1) voltar(back, "erro", "As metas precisam ser números inteiros maiores que zero");
    await db
      .insert(metas)
      .values({ empresaId, competencia, indicador, alvo })
      .onConflictDoUpdate({ target: [metas.empresaId, metas.competencia, metas.indicador], set: { alvo } });
  }
  revalidatePath("/cliente", "layout");
  voltar(back, "ok", "Metas salvas");
}

// ───────── relatório mensal ─────────

export async function salvarComentarioRelatorio(fd: FormData) {
  await requireAdmin();
  const empresaId = uuid.parse(str(fd, "empresaId"));
  const mes = str(fd, "mes");
  if (!/^\d{4}-\d{2}$/.test(mes)) voltar("/cliente/relatorio", "erro", "Mês inválido");
  const back = `/cliente/relatorio?empresa=${empresaId}&mes=${mes}`;
  const comentario = str(fd, "comentario").slice(0, 4000) || null;
  await getOrm()
    .insert(relatorios)
    .values({ empresaId, competencia: `${mes}-01`, comentario })
    .onConflictDoUpdate({ target: [relatorios.empresaId, relatorios.competencia], set: { comentario, atualizadoEm: new Date() } });
  revalidatePath("/cliente/relatorio");
  voltar(back, "ok", "Comentário salvo");
}
