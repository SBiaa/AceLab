"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getOrm } from "@/db";
import { avisarAdmin } from "@/lib/notify";
import { AcessoNegadoError } from "@/server/dal";
import { responderPost } from "@/server/dal-aprovacao";
import { requireCliente } from "@/server/session";

const uuid = z.string().uuid();

function voltar(empresaId: string | null, tipo: "ok" | "erro", msg: string): never {
  const q = new URLSearchParams({ [tipo]: msg });
  if (empresaId) q.set("empresa", empresaId);
  redirect(`/cliente/aprovacao?${q.toString()}`);
}

/** O cliente aprova ou pede ajuste. A checagem de que o post é da empresa dele acontece na camada de dados. */
export async function responderAprovacao(fd: FormData) {
  const actor = await requireCliente();
  const postId = uuid.safeParse(String(fd.get("postId") ?? ""));
  const empresaParam = String(fd.get("empresa") ?? "");
  const empresaId = uuid.safeParse(empresaParam).success ? empresaParam : null;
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
  revalidatePath("/cliente", "layout");
  revalidatePath("/admin", "layout");
  voltar(r.empresaId, "ok", acao === "aprovou" ? "Post aprovado. Obrigada! ✦" : "Pedido de ajuste enviado. A gente já cuida disso ✦");
}
