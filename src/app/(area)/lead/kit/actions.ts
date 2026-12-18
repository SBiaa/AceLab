"use server";

import { redirect } from "next/navigation";
import { getOrm } from "@/db";
import { validarLinkGoogle } from "@/lib/google-link";
import { chaveDeLimite, consumirCota } from "@/lib/limites";
import { criarKit } from "@/server/dal-leads";
import { requireFerramenta } from "@/server/session";

export type KitState = { erro?: string };

export async function gerarKit(_prev: KitState, fd: FormData): Promise<KitState> {
  const actor = await requireFerramenta("kit_google");
  const nome = String(fd.get("nomeNegocio") ?? "").trim();
  if (nome.length < 2) return { erro: "Qual é o nome do seu negócio?" };
  const link = validarLinkGoogle(String(fd.get("googleUrl") ?? ""));
  if (!link.ok) return { erro: link.erro };
  const db = getOrm();
  if (!(await consumirCota(db, chaveDeLimite("kit", actor.id), 10, 60))) return { erro: "Muitos kits seguidos. Espere um pouco e tente de novo." };
  const kit = await criarKit(db, actor, nome, link.url);
  redirect(`/lead/kit/${kit.id}`);
}
