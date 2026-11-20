"use server";

import { redirect } from "next/navigation";
import { getOrm } from "@/db";
import { avisarAdmin } from "@/lib/notify";
import { garantirUsuario, registrarLead } from "@/server/dal-leads";
import { enviarLinkDeAcesso, lerContato, protegerAcaoPublica } from "@/server/lead-flow";

export type CadastroState = { erro?: string };

/** Cadastro público: cria o lead e manda o link de acesso. A resposta é igual para e-mail novo ou já existente. */
export async function cadastrar(_prev: CadastroState, fd: FormData): Promise<CadastroState> {
  const c = lerContato(fd);
  if (!c.ok) return { erro: c.erro };
  const guarda = await protegerAcaoPublica(fd, "cadastro", c.contato.email);
  if (!guarda.ok) return { erro: guarda.erro };

  const db = getOrm();
  const usuario = await garantirUsuario(db, c.contato);
  const lead = await registrarLead(db, usuario, "cadastro");
  if (lead && lead.criadoEm.getTime() > Date.now() - 5000) {
    await avisarAdmin("Novo lead na área aberta", `${c.contato.nome} (${c.contato.email}, ${c.contato.telefone}) se cadastrou.`);
  }
  await enviarLinkDeAcesso(usuario.email, "/lead");
  redirect("/entrar/verifique");
}
