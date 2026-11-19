import { cache } from "react";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { getOrm } from "@/db";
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

/** Cliente (ou admin visualizando). Lead cai de volta na tela de entrada. */
export async function requireCliente(): Promise<Actor> {
  const actor = await requireUser();
  if (actor.papel === "lead") redirect("/entrar");
  return actor;
}

/** Empresa em exibição: a escolhida via ?empresa= (se o usuário tiver acesso) ou a primeira. */
export async function getEmpresaAtual(actor: Actor, escolhida?: string) {
  const lista = await listEmpresasDoUsuario(getOrm(), actor);
  const atual = lista.find((e) => e.id === escolhida) ?? lista[0] ?? null;
  return { atual, lista };
}
