"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getOrm } from "@/db";
import { avisarAdmin } from "@/lib/notify";
import { AcessoNegadoError } from "@/server/dal";
import { desfazerResposta, responderPost } from "@/server/dal-aprovacao";
import { requireCliente } from "@/server/session";

const uuid = z.string().uuid();

function voltar(empresaId: string | null, tipo: "ok" | "erro", msg: string, extra: Record<string, string> = {}): never {
  const q = new URLSearchParams({ [tipo]: msg, ...extra });
  if (empresaId) q.set("empresa", empresaId);
  redirect(`/cliente/aprovacao?${q.toString()}`);
}

function empresaDoForm(fd: FormData) {
  const v = String(fd.get("empresa") ?? "");
  return uuid.safeParse(v).success ? v : null;
}

function revalidar() {
  revalidatePath("/cliente", "layout");
  revalidatePath("/admin", "layout");
}

/** O cliente aprova ou pede ajuste. A checagem de que o post é da empresa dele acontece na camada de dados. */
export async function responderAprovacao(fd: FormData) {
  const actor = await requireCliente();
  const postId = uuid.safeParse(String(fd.get("postId") ?? ""));
  const empresaId = empresaDoForm(fd);
  const acao = fd.get("acao") === "ajuste" ? "pediu_ajuste" : "aprovou";
  if (!postId.success) voltar(empresaId, "erro", "Não encontrei esse post.");
  const texto = String(fd.get("texto") ?? "").slice(0, 1000);

  let r;
  try {
    r = await responderPost(getOrm(), actor, postId.data, acao, texto);
  } catch (e) {
    if (e instanceof AcessoNegadoError) voltar(empresaId, "erro", "Não encontrei esse post.");
    throw e;
  }
  if (!r.ok) {
    voltar(
      empresaId,
      "erro",
      r.motivo === "texto_obrigatorio"
        ? "Conta pra gente o que você quer mudar, assim a gente ajusta certinho."
        : r.motivo === "ja_respondido"
          ? "Esse post já foi respondido. Obrigada!"
          : "Não encontrei esse post."
    );
  }
  await avisarAdmin(
    acao === "aprovou" ? "Post aprovado pelo cliente" : "Cliente pediu ajuste em um post",
    `${acao === "aprovou" ? "Aprovado" : "Ajuste pedido"} (post ${postId.data}).${texto ? `\n\nMensagem: ${texto}` : ""}`
  );
  revalidar();
  voltar(
    r.empresaId,
    "ok",
    acao === "aprovou" ? "Post aprovado. Obrigada!" : "Pedido de ajuste enviado. A gente já cuida disso.",
    acao === "aprovou" ? { desfazer: postId.data, festa: "1" } : { desfazer: postId.data }
  );
}

/** Aprova de uma vez todos os posts de uma semana. */
export async function aprovarVarios(fd: FormData) {
  const actor = await requireCliente();
  const empresaId = empresaDoForm(fd);
  const ids = fd.getAll("postId").map(String).filter((v) => uuid.safeParse(v).success).slice(0, 50);
  if (ids.length === 0) voltar(empresaId, "erro", "Não encontrei os posts dessa semana.");
  let aprovados = 0;
  try {
    for (const id of ids) {
      const r = await responderPost(getOrm(), actor, id, "aprovou", null);
      if (r.ok) aprovados++;
    }
  } catch (e) {
    if (e instanceof AcessoNegadoError) voltar(empresaId, "erro", "Não encontrei esses posts.");
    throw e;
  }
  if (aprovados === 0) voltar(empresaId, "erro", "Esses posts já tinham sido respondidos. Obrigada!");
  await avisarAdmin(`${aprovados} posts aprovados pelo cliente`, `Aprovação em lote: ${ids.join(", ")}`);
  revalidar();
  voltar(empresaId, "ok", aprovados === 1 ? "Post aprovado. Obrigada!" : `${aprovados} posts aprovados. Obrigada!`, { festa: "1" });
}

/** Desfaz a última resposta (logo depois de aprovar ou pedir ajuste). */
export async function desfazerAprovacao(fd: FormData) {
  const actor = await requireCliente();
  const postId = uuid.safeParse(String(fd.get("postId") ?? ""));
  if (!postId.success) voltar(null, "erro", "Não encontrei esse post.");
  let r;
  try {
    r = await desfazerResposta(getOrm(), actor, postId.data);
  } catch (e) {
    if (e instanceof AcessoNegadoError) voltar(null, "erro", "Não encontrei esse post.");
    throw e;
  }
  if (!r.ok) voltar(null, "erro", "Não dá mais para desfazer — fala com a gente no WhatsApp que a gente ajusta.");
  await avisarAdmin("Cliente desfez uma resposta", `O post ${postId.data} voltou para aguardando aprovação.`);
  revalidar();
  voltar(r.empresaId, "ok", "Pronto, desfeito. O post voltou para a sua lista.");
}
