"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getOrm } from "@/db";
import { arquivarTopico, moderarComentario, moderarTopico } from "@/server/dal-comunidade";
import { requireAdmin } from "@/server/session";

const uuid = z.string().uuid();

function voltar(tipo: "ok" | "erro", msg: string): never {
  redirect(`/admin/comunidade?${new URLSearchParams({ [tipo]: msg }).toString()}`);
}

function revalidar() {
  revalidatePath("/admin", "layout");
  revalidatePath("/comunidade", "layout");
}

export async function moderar(fd: FormData) {
  const actor = await requireAdmin();
  const id = uuid.safeParse(String(fd.get("id") ?? ""));
  if (!id.success) voltar("erro", "Tópico inválido.");
  const aprovar = fd.get("decisao") === "aprovar";
  const motivo = String(fd.get("motivo") ?? "").trim();
  if (!aprovar && motivo.length < 3) voltar("erro", "Para recusar, escreva o motivo (o autor vai ver).");
  const t = await moderarTopico(getOrm(), actor, id.data, aprovar ? { aprovar: true } : { aprovar: false, motivo: motivo.slice(0, 300) });
  revalidar();
  if (!t) voltar("erro", "Esse tópico já tinha sido moderado.");
  voltar("ok", aprovar ? "Tópico publicado." : "Tópico recusado.");
}

export async function arquivar(fd: FormData) {
  const actor = await requireAdmin();
  const id = uuid.safeParse(String(fd.get("id") ?? ""));
  if (!id.success) voltar("erro", "Tópico inválido.");
  const arq = fd.get("arquivar") === "sim";
  const t = await arquivarTopico(getOrm(), actor, id.data, arq);
  revalidar();
  if (!t) voltar("erro", "Nada mudou: o tópico já estava assim.");
  voltar("ok", arq ? "Tópico arquivado." : "Tópico de volta ao ar.");
}

export async function moderarComentarioAdmin(fd: FormData) {
  const actor = await requireAdmin();
  const id = uuid.safeParse(String(fd.get("id") ?? ""));
  if (!id.success) voltar("erro", "Comentário inválido.");
  const status = fd.get("status") === "oculto" ? "oculto" : "publicado";
  await moderarComentario(getOrm(), actor, id.data, status);
  revalidar();
  voltar("ok", status === "oculto" ? "Comentário oculto." : "Comentário visível de novo.");
}
