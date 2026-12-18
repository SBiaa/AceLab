"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getOrm } from "@/db";
import { faixaFaturamentoEnum, tempoMercadoEnum, topicoTipoEnum, votoPosicaoEnum } from "@/db/schema";
import { ehCanal, ehRamo, UFS } from "@/lib/comunidade-tags";
import { chaveDeLimite, consumirCota } from "@/lib/limites";
import { avisarAdmin } from "@/lib/notify";
import { AcessoNegadoError } from "@/server/dal";
import {
  apagarComentario,
  comentar,
  ComunidadeInvalidoError,
  criarTopico,
  PerfilIncompletoError,
  salvarPerfil,
  votar,
} from "@/server/dal-comunidade";
import { requireFerramenta } from "@/server/session";

const uuid = z.string().uuid();
const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();

function voltar(caminho: string, tipo: "ok" | "erro", msg: string, extra?: Record<string, string>): never {
  const q = new URLSearchParams({ ...extra, [tipo]: msg });
  redirect(`${caminho}?${q.toString()}`);
}

/** Erros esperados viram aviso na tela; o resto sobe. */
function tratar(e: unknown, caminho: string): never {
  if (e instanceof PerfilIncompletoError) voltar("/comunidade/perfil", "erro", "Antes de participar, complete seu perfil.");
  if (e instanceof ComunidadeInvalidoError) voltar(caminho, "erro", e.message);
  if (e instanceof AcessoNegadoError) voltar("/comunidade", "erro", "Esse tópico não está mais disponível.");
  throw e;
}

// ───────── perfil ─────────

const perfilSchema = z.object({
  apelido: z.string().min(2, "Escolha um nome para aparecer na comunidade.").max(40, "Nome muito longo (até 40 letras)."),
  nomeNegocio: z.string().max(120).nullable(),
  ramo: z.string().refine(ehRamo, "Escolha o ramo do seu negócio."),
  tempoMercado: z.enum(tempoMercadoEnum.enumValues, { error: "Diga há quanto tempo o negócio existe." }),
  faturamento: z.enum(faixaFaturamentoEnum.enumValues, { error: "Escolha a faixa de faturamento (ou \"prefiro não dizer\")." }),
  canais: z.array(z.string().refine(ehCanal)).min(1, "Marque pelo menos um canal onde você vende."),
  uf: z.enum(UFS).nullable(),
});

export async function salvarMeuPerfil(fd: FormData) {
  const actor = await requireFerramenta("comunidade");
  if (fd.get("consentimento") !== "sim") {
    voltar("/comunidade/perfil", "erro", "Para participar, confirme que entendeu como as tags são usadas.");
  }
  const r = perfilSchema.safeParse({
    apelido: str(fd, "apelido"),
    nomeNegocio: str(fd, "nomeNegocio") || null,
    ramo: str(fd, "ramo"),
    tempoMercado: str(fd, "tempoMercado"),
    faturamento: str(fd, "faturamento"),
    canais: fd.getAll("canais").map(String),
    uf: str(fd, "uf") || null,
  });
  if (!r.success) voltar("/comunidade/perfil", "erro", r.error.issues[0].message);
  await salvarPerfil(getOrm(), actor, r.data);
  revalidatePath("/comunidade", "layout");
  voltar("/comunidade", "ok", "Perfil salvo! Agora é só participar.");
}

// ───────── tópicos ─────────

const topicoSchema = z.object({
  tipo: z.enum(topicoTipoEnum.enumValues, { error: "Escolha o tipo de publicação." }),
  titulo: z.string().min(8, "Conta em uma frase (pelo menos 8 letras).").max(160, "Título muito longo (até 160 letras)."),
  texto: z.string().max(3000, "Texto muito longo (até 3.000 letras).").nullable(),
  ramo: z.string().refine(ehRamo, "Ramo inválido.").nullable(),
  opcoes: z.array(z.string().max(80, "Cada opção pode ter até 80 letras.")),
});

export async function publicarTopico(fd: FormData) {
  const actor = await requireFerramenta("comunidade");
  const r = topicoSchema.safeParse({
    tipo: str(fd, "tipo"),
    titulo: str(fd, "titulo"),
    texto: str(fd, "texto") || null,
    ramo: str(fd, "ramo") || null,
    opcoes: fd.getAll("opcoes").map((o) => String(o).trim()).filter(Boolean),
  });
  if (!r.success) voltar("/comunidade/novo", "erro", r.error.issues[0].message);

  const db = getOrm();
  if (actor.papel !== "admin" && !(await consumirCota(db, chaveDeLimite("comunidade-topico", actor.id), 5, 24 * 60))) {
    voltar("/comunidade/novo", "erro", "Você já publicou bastante hoje. Tente de novo amanhã.");
  }
  let id: string;
  try {
    const t = await criarTopico(db, actor, r.data);
    id = t.id;
    if (t.status === "pendente") {
      await avisarAdmin(`Comunidade: novo tópico para aprovar`, `${r.data.titulo}\n\n${r.data.texto ?? ""}`);
    }
  } catch (e) {
    tratar(e, "/comunidade/novo");
  }
  revalidatePath("/comunidade", "layout");
  revalidatePath("/admin", "layout");
  if (actor.papel === "admin") voltar(`/comunidade/${id}`, "ok", "Publicado!");
  voltar("/comunidade/novo", "ok", "Recebemos! Seu tópico aparece para todos assim que for aprovado.");
}

// ───────── votos e comentários ─────────

export async function votarTopico(fd: FormData) {
  const actor = await requireFerramenta("comunidade");
  const topico = uuid.safeParse(str(fd, "topico"));
  if (!topico.success) voltar("/comunidade", "erro", "Tópico inválido.");
  const caminho = `/comunidade/${topico.data}`;
  const opcao = str(fd, "opcao");
  const posicao = z.enum(votoPosicaoEnum.enumValues).safeParse(str(fd, "posicao"));
  const voto = posicao.success ? { posicao: posicao.data } : uuid.safeParse(opcao).success ? { opcaoId: opcao } : null;
  if (!voto) voltar(caminho, "erro", "Escolha uma opção.");
  try {
    await votar(getOrm(), actor, topico.data, voto);
  } catch (e) {
    tratar(e, caminho);
  }
  revalidatePath(caminho);
  voltar(caminho, "ok", "Valeu! Seu voto entrou no termômetro.");
}

export async function comentarTopico(fd: FormData) {
  const actor = await requireFerramenta("comunidade");
  const topico = uuid.safeParse(str(fd, "topico"));
  if (!topico.success) voltar("/comunidade", "erro", "Tópico inválido.");
  const caminho = `/comunidade/${topico.data}`;
  const texto = str(fd, "texto");
  if (texto.length < 3) voltar(caminho, "erro", "Escreva um pouco mais.");
  if (texto.length > 2000) voltar(caminho, "erro", "Comentário muito longo (até 2.000 letras).");
  const db = getOrm();
  if (actor.papel !== "admin" && !(await consumirCota(db, chaveDeLimite("comunidade-comentario", actor.id), 30, 60))) {
    voltar(caminho, "erro", "Muitos comentários seguidos. Espere um pouco e tente de novo.");
  }
  try {
    await comentar(db, actor, topico.data, texto);
  } catch (e) {
    tratar(e, caminho);
  }
  revalidatePath(caminho);
  voltar(caminho, "ok", "Comentário publicado.");
}

export async function apagarMeuComentario(fd: FormData) {
  const actor = await requireFerramenta("comunidade");
  const topico = uuid.safeParse(str(fd, "topico"));
  const comentario = uuid.safeParse(str(fd, "comentario"));
  if (!topico.success || !comentario.success) voltar("/comunidade", "erro", "Comentário inválido.");
  const caminho = `/comunidade/${topico.data}`;
  try {
    await apagarComentario(getOrm(), actor, comentario.data);
  } catch (e) {
    if (e instanceof AcessoNegadoError) voltar(caminho, "erro", "Não foi possível apagar esse comentário.");
    throw e;
  }
  revalidatePath(caminho);
  voltar(caminho, "ok", "Comentário apagado.");
}
