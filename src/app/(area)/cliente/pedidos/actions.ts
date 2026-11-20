"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getOrm } from "@/db";
import { avisarAdmin } from "@/lib/notify";
import { PEDIDO_TIPO_LABEL } from "@/lib/pedidos";
import { AcessoNegadoError } from "@/server/dal";
import { criarPedido } from "@/server/dal-fase4";
import { requireCliente } from "@/server/session";

const uuid = z.string().uuid();

function voltar(empresaId: string | null, tipo: "ok" | "erro", msg: string): never {
  const q = new URLSearchParams({ [tipo]: msg });
  if (empresaId) q.set("empresa", empresaId);
  redirect(`/cliente/pedidos?${q.toString()}`);
}

/** O cliente abre um pedido. A checagem de que a empresa é dele acontece na camada de dados. */
export async function abrirPedido(fd: FormData) {
  const actor = await requireCliente();
  const empresaParam = String(fd.get("empresa") ?? "");
  const empresa = uuid.safeParse(empresaParam);
  if (!empresa.success) voltar(null, "erro", "Escolha a empresa e tente de novo.");
  const tipo = z.enum(["arte", "duvida", "outro"]).safeParse(String(fd.get("tipo") ?? ""));
  const titulo = String(fd.get("titulo") ?? "").trim();
  const descricao = String(fd.get("descricao") ?? "").trim();
  if (!tipo.success) voltar(empresa.data, "erro", "Escolha o tipo do pedido.");
  if (titulo.length < 3) voltar(empresa.data, "erro", "Conta em poucas palavras o que você precisa.");

  try {
    await criarPedido(getOrm(), actor, empresa.data, { tipo: tipo.data, titulo, descricao: descricao || null });
  } catch (e) {
    if (e instanceof AcessoNegadoError) voltar(null, "erro", "Não consegui abrir o pedido. Tente de novo.");
    throw e;
  }
  await avisarAdmin(`Novo pedido: ${titulo.slice(0, 80)}`, `${PEDIDO_TIPO_LABEL[tipo.data]}.\n\n${descricao}`);
  revalidatePath("/cliente", "layout");
  revalidatePath("/admin", "layout");
  voltar(empresa.data, "ok", "Pedido enviado! Respondemos em até 24h ✦");
}
