import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { getOrm } from "@/db";
import type { ChaveFerramenta } from "@/lib/ferramentas";
import { podeUsar } from "./acesso";
import { listEmpresasDoUsuario, type Actor } from "./dal";

export const getActor = cache(async (): Promise<Actor | null> => {
  const s = await auth();
  return s?.user?.id ? { id: s.user.id, papel: s.user.papel } : null;
});

/** Qualquer usuário logado. */
export async function requireUser(): Promise<Actor> {
  const actor = await getActor();
  if (!actor) redirect("/entrar");
  return actor;
}

/** Somente admin. Use no topo de TODA página e Server Action de /admin. */
export async function requireAdmin(): Promise<Actor> {
  const actor = await requireUser();
  if (actor.papel !== "admin") redirect("/cliente");
  return actor;
}

/** Cliente (ou admin visualizando). Lead vai para a área de membros. */
export async function requireCliente(): Promise<Actor> {
  const actor = await requireUser();
  if (actor.papel === "lead") redirect("/lead");
  return actor;
}

/** Uma consulta por requisição, mesmo com layout + página perguntando. */
const podeUsarCache = cache(async (id: string, papel: Actor["papel"], chave: ChaveFerramenta) => podeUsar(getOrm(), { id, papel }, chave));

/**
 * Logado e com acesso à ferramenta (regra do admin em /admin/ferramentas); senão vai para a tela que
 * explica quem pode usar. Use no topo de TODA página e Server Action de uma ferramenta.
 */
export async function requireFerramenta(chave: ChaveFerramenta): Promise<Actor> {
  const actor = await requireUser();
  if (!(await podeUsarCache(actor.id, actor.papel, chave))) redirect(`/ferramentas/bloqueada?f=${chave}`);
  return actor;
}

/** Cookie com a empresa escolhida no seletor do cabeçalho (vale só para /cliente). */
export const COOKIE_EMPRESA = "ace_empresa";

/**
 * Empresa em exibição: a do ?empresa= (link compartilhado), senão a escolhida no seletor (cookie),
 * senão a primeira. Só vale se o usuário tiver acesso — a lista já vem filtrada pela DAL.
 */
export async function getEmpresaAtual(actor: Actor, escolhida?: string) {
  const lista = await listEmpresasDoUsuario(getOrm(), actor);
  const salva = (await cookies()).get(COOKIE_EMPRESA)?.value;
  const atual = lista.find((e) => e.id === escolhida) ?? lista.find((e) => e.id === salva) ?? lista[0] ?? null;
  return { atual, lista };
}
