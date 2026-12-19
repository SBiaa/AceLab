"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getOrm } from "@/db";
import { nivelAcessoEnum } from "@/db/schema";
import { getFerramenta } from "@/lib/ferramentas";
import { hojeISO, parseBRLToCentavos } from "@/lib/format";
import { salvarRegra } from "@/server/acesso";
import { ativarAssinaturaMembro, encerrarAssinaturasMembro } from "@/server/dal-membros";
import { requireAdmin } from "@/server/session";

function voltar(caminho: string, tipo: "ok" | "erro", msg: string): never {
  redirect(`${caminho}?${new URLSearchParams({ [tipo]: msg }).toString()}`);
}

export async function salvarAcessoFerramenta(fd: FormData) {
  const actor = await requireAdmin();
  const chave = String(fd.get("chave") ?? "");
  const f = getFerramenta(chave);
  if (!f) voltar("/admin/ferramentas", "erro", "Ferramenta desconhecida.");
  const niveis = z.array(z.enum(nivelAcessoEnum.enumValues)).safeParse(fd.getAll("niveis").map(String));
  if (!niveis.success) voltar("/admin/ferramentas", "erro", "Nível inválido.");
  const ativa = fd.get("ativa") === "sim";
  await salvarRegra(getOrm(), actor, chave, { niveis: niveis.data, ativa });
  revalidatePath("/", "layout");
  voltar("/admin/ferramentas", "ok", `${f.nome}: acesso salvo.`);
}

const assinaturaSchema = z.object({
  usuarioId: z.string().uuid(),
  inicio: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Informe o início."),
  fim: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable(),
  status: z.enum(["ativa", "teste"]),
  observacao: z.string().max(300).nullable(),
});

export async function ativarAssinatura(fd: FormData) {
  const actor = await requireAdmin();
  const s = (k: string) => String(fd.get(k) ?? "").trim();
  const r = assinaturaSchema.safeParse({
    usuarioId: s("usuarioId"),
    inicio: s("inicio") || hojeISO(),
    fim: s("fim") || null,
    status: s("status") || "ativa",
    observacao: s("observacao") || null,
  });
  if (!r.success) voltar("/admin/membros", "erro", r.error.issues[0].message);
  if (r.data.fim && r.data.fim < r.data.inicio) voltar("/admin/membros", "erro", "O fim não pode ser antes do início.");
  const valorCentavos = s("valor") ? parseBRLToCentavos(s("valor")) : null;
  await ativarAssinaturaMembro(getOrm(), actor, { ...r.data, valorCentavos });
  revalidatePath("/", "layout");
  voltar("/admin/membros", "ok", "Assinatura ativada.");
}

export async function encerrarAssinatura(fd: FormData) {
  const actor = await requireAdmin();
  const id = z.string().uuid().safeParse(String(fd.get("usuarioId") ?? ""));
  if (!id.success) voltar("/admin/membros", "erro", "Membro inválido.");
  await encerrarAssinaturasMembro(getOrm(), actor, id.data);
  revalidatePath("/", "layout");
  voltar("/admin/membros", "ok", "Assinatura encerrada.");
}
