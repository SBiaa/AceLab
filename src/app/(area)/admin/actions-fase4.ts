"use server";

/** Server Actions da Fase 4 (admin): fila de pedidos, arquivos da marca e entregas. Todas começam com requireAdmin(). */
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { getOrm } from "@/db";
import { arquivoCategoriaEnum, arquivos, entregas, pedidos } from "@/db/schema";
import { UploadError, enviarArquivoDaMarca } from "@/lib/upload";
import { requireAdmin } from "@/server/session";

function voltar(path: string, tipo: "ok" | "erro", msg: string): never {
  redirect(`${path}${path.includes("?") ? "&" : "?"}${tipo}=${encodeURIComponent(msg)}`);
}
const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const opt = (fd: FormData, k: string) => str(fd, k) || null;
const uuid = z.string().uuid();
const dataIso = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data inválida");
const urlHttp = z.string().url().refine((u) => /^https?:\/\//i.test(u), "Links precisam começar com http:// ou https://");

// ───────── pedidos ─────────

export async function atualizarPedido(fd: FormData) {
  await requireAdmin();
  const id = uuid.parse(str(fd, "id"));
  const status = z.enum(["aberto", "respondido", "em_andamento", "concluido"]).safeParse(str(fd, "status"));
  const back = "/admin/pedidos";
  if (!status.success) voltar(back, "erro", "Status inválido");
  const resposta = opt(fd, "resposta");
  const db = getOrm();
  const [atual] = await db.select().from(pedidos).where(eq(pedidos.id, id)).limit(1);
  if (!atual) voltar(back, "erro", "Pedido não encontrado");
  // Responder (texto ou qualquer status além de "aberto") marca o horário da primeira resposta: é ele que fecha o contador de 24h.
  const respondendo = status.data !== "aberto" || !!resposta;
  await db
    .update(pedidos)
    .set({
      status: status.data,
      resposta: resposta ?? atual.resposta,
      respondidoEm: atual.respondidoEm ?? (respondendo ? new Date() : null),
      concluidoEm: status.data === "concluido" ? (atual.concluidoEm ?? new Date()) : null,
    })
    .where(eq(pedidos.id, id));
  revalidatePath("/admin", "layout");
  revalidatePath("/cliente", "layout");
  voltar(back, "ok", "Pedido atualizado");
}

// ───────── arquivos da marca ─────────

export async function criarArquivo(fd: FormData) {
  await requireAdmin();
  const empresaId = uuid.parse(str(fd, "empresaId"));
  const back = `/admin/arquivos?empresa=${empresaId}`;
  const categoria = z.enum(arquivoCategoriaEnum.enumValues).safeParse(str(fd, "categoria"));
  if (!categoria.success) voltar(back, "erro", "Escolha a categoria");
  let url = opt(fd, "url");
  const arq = fd.get("arquivo");
  try {
    if (arq instanceof File && arq.size > 0) url = await enviarArquivoDaMarca(arq, empresaId);
  } catch (e) {
    if (e instanceof UploadError) voltar(back, "erro", e.message);
    throw e;
  }
  if (!url || !urlHttp.safeParse(url).success) voltar(back, "erro", "Envie um arquivo ou cole um link que comece com https://");
  const nome = str(fd, "nome") || (arq instanceof File && arq.size > 0 ? arq.name : "Arquivo");
  await getOrm().insert(arquivos).values({ empresaId, categoria: categoria.data, nome: nome.slice(0, 160), url });
  revalidatePath("/cliente", "layout");
  voltar(back, "ok", "Arquivo adicionado");
}

export async function excluirArquivo(fd: FormData) {
  await requireAdmin();
  const empresaId = uuid.parse(str(fd, "empresaId"));
  await getOrm().delete(arquivos).where(and(eq(arquivos.id, uuid.parse(str(fd, "id"))), eq(arquivos.empresaId, empresaId)));
  revalidatePath("/cliente", "layout");
  voltar(`/admin/arquivos?empresa=${empresaId}`, "ok", "Arquivo removido");
}

// ───────── entregas (linha do tempo manual) ─────────

export async function criarEntrega(fd: FormData) {
  await requireAdmin();
  const empresaId = uuid.parse(str(fd, "empresaId"));
  const back = `/admin/entregas?empresa=${empresaId}`;
  const data = dataIso.safeParse(str(fd, "data"));
  const titulo = str(fd, "titulo");
  const link = opt(fd, "link");
  if (!data.success) voltar(back, "erro", "Informe a data");
  if (titulo.length < 3) voltar(back, "erro", "Escreva o que foi entregue");
  if (link && !urlHttp.safeParse(link).success) voltar(back, "erro", "O link precisa começar com https://");
  await getOrm().insert(entregas).values({ empresaId, data: data.data, titulo: titulo.slice(0, 200), descricao: opt(fd, "descricao"), tipo: opt(fd, "tipo"), link });
  revalidatePath("/cliente", "layout");
  voltar(back, "ok", "Entrega registrada");
}

export async function excluirEntrega(fd: FormData) {
  await requireAdmin();
  const empresaId = uuid.parse(str(fd, "empresaId"));
  await getOrm().delete(entregas).where(and(eq(entregas.id, uuid.parse(str(fd, "id"))), eq(entregas.empresaId, empresaId)));
  revalidatePath("/cliente", "layout");
  voltar(`/admin/entregas?empresa=${empresaId}`, "ok", "Entrega removida");
}
