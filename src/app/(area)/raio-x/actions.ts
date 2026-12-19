"use server";

import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { getOrm } from "@/db";
import { avisarAdmin } from "@/lib/notify";
import { PERGUNTAS, type Respostas } from "@/lib/raio-x";
import { ferramentaPublicaAtiva } from "@/server/acesso";
import { garantirUsuario, registrarLead, salvarRaioX } from "@/server/dal-leads";
import { enviarLinkDeAcesso, lerContato, protegerAcaoPublica } from "@/server/lead-flow";

export type RaioXState = { erro?: string };

const txt = (fd: FormData, k: string, max: number) => String(fd.get(k) ?? "").trim().slice(0, max) || null;

/**
 * Raio-X: quem já está logado grava direto; quem não está informa o contato (vira lead),
 * e o resultado só abre depois de clicar no link do e-mail (confirma que o e-mail é real).
 */
export async function enviarRaioX(_prev: RaioXState, fd: FormData): Promise<RaioXState> {
  if (!(await ferramentaPublicaAtiva(getOrm(), "raio_x"))) return { erro: "O Raio-X está fora do ar no momento. Tente mais tarde." };
  const nomeNegocio = txt(fd, "nomeNegocio", 160);
  if (!nomeNegocio || nomeNegocio.length < 2) return { erro: "Qual é o nome do seu negócio?" };

  const respostas: Respostas = {};
  for (const p of PERGUNTAS) {
    const v = fd.get(`q_${p.id}`);
    if (v !== "sim" && v !== "nao") return { erro: "Responda todas as perguntas para a nota ficar certinha." };
    respostas[p.id] = v === "sim";
  }
  const negocio = { nomeNegocio, segmento: txt(fd, "segmento", 160), instagram: txt(fd, "instagram", 120), googleUrl: txt(fd, "googleUrl", 600), whatsapp: txt(fd, "whatsapp", 40) };
  const db = getOrm();
  const sessao = await auth();

  if (sessao?.user?.id) {
    const guarda = await protegerAcaoPublica(fd, "raiox", sessao.user.email ?? null);
    if (!guarda.ok) return { erro: guarda.erro };
    const rx = await salvarRaioX(db, sessao.user.id, negocio, respostas);
    redirect(`/raio-x/${rx.id}`);
  }

  const c = lerContato(fd);
  if (!c.ok) return { erro: c.erro };
  const guarda = await protegerAcaoPublica(fd, "raiox", c.contato.email);
  if (!guarda.ok) return { erro: guarda.erro };

  const usuario = await garantirUsuario(db, c.contato);
  await registrarLead(db, usuario, "raio_x");
  const rx = await salvarRaioX(db, usuario.id, negocio, respostas);
  await avisarAdmin("Novo Raio-X feito", `${c.contato.nome} (${c.contato.email}, ${c.contato.telefone}) — ${nomeNegocio}.`);
  await enviarLinkDeAcesso(usuario.email, `/raio-x/${rx.id}`, "raio-x");
  redirect("/raio-x/enviado");
}
