"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getOrm } from "@/db";
import { postTipoEnum, redeSocialEnum } from "@/db/schema";
import { hojeISO } from "@/lib/format";
import { chaveDeLimite, consumirCota } from "@/lib/limites";
import { AcessoNegadoError } from "@/server/dal";
import {
  apagarPerfil,
  apagarPostInsights,
  atualizarPostInsights,
  criarPerfil,
  criarPostInsights,
  InsightsInvalidoError,
  registrarSeguidores,
} from "@/server/dal-insights";
import { requireFerramenta } from "@/server/session";

const BASE = "/ferramentas/insights";
const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();

function voltar(caminho: string, tipo: "ok" | "erro", msg: string): never {
  const [path, query] = caminho.split("?");
  const q = new URLSearchParams(query);
  q.set(tipo, msg);
  redirect(`${path}?${q.toString()}`);
}

function tratar(e: unknown, caminho: string): never {
  if (e instanceof InsightsInvalidoError) voltar(caminho, "erro", e.message);
  if (e instanceof AcessoNegadoError) voltar(BASE, "erro", "Esse item não existe mais.");
  throw e;
}

/** Campo numérico opcional: vazio = 0; aceita "1.234". */
const numero = z.preprocess(
  (v) => (v === "" || v === null || v === undefined ? 0 : Number(String(v).replace(/\./g, "").replace(",", "."))),
  z.number({ error: "Use só números nos resultados." }).int("Use números inteiros.").min(0, "Os números não podem ser negativos.").max(1_000_000_000)
);

// ───────── perfis ─────────

const perfilSchema = z.object({
  rede: z.enum(redeSocialEnum.enumValues, { error: "Escolha a rede." }),
  arroba: z
    .string()
    .min(2, "Informe o @ ou o nome do perfil.")
    .max(60, "Nome muito longo.")
    .transform((s) => (s.startsWith("@") ? s : `@${s}`)),
  seguidores: z.preprocess((v) => (v === "" ? null : v), numero.nullable()),
});

export async function criarMeuPerfil(fd: FormData) {
  const actor = await requireFerramenta("insights");
  const r = perfilSchema.safeParse({ rede: str(fd, "rede"), arroba: str(fd, "arroba").replace(/\s/g, ""), seguidores: str(fd, "seguidores") });
  if (!r.success) voltar(`${BASE}/perfis`, "erro", r.error.issues[0].message);
  try {
    await criarPerfil(getOrm(), actor, { ...r.data, hoje: hojeISO() });
  } catch (e) {
    tratar(e, `${BASE}/perfis`);
  }
  revalidatePath(BASE, "layout");
  voltar(`${BASE}/perfis`, "ok", "Rede adicionada! Agora registre seus posts.");
}

export async function atualizarSeguidores(fd: FormData) {
  const actor = await requireFerramenta("insights");
  const id = z.string().uuid().safeParse(str(fd, "perfilId"));
  const n = numero.safeParse(str(fd, "seguidores"));
  if (!id.success || !n.success || str(fd, "seguidores") === "") voltar(`${BASE}/perfis`, "erro", "Informe o número de seguidores.");
  try {
    await registrarSeguidores(getOrm(), actor, id.data, hojeISO(), n.data);
  } catch (e) {
    tratar(e, `${BASE}/perfis`);
  }
  revalidatePath(BASE, "layout");
  voltar(`${BASE}/perfis`, "ok", "Seguidores atualizados.");
}

export async function apagarMeuPerfil(fd: FormData) {
  const actor = await requireFerramenta("insights");
  const id = z.string().uuid().safeParse(str(fd, "perfilId"));
  if (!id.success) voltar(`${BASE}/perfis`, "erro", "Perfil inválido.");
  try {
    await apagarPerfil(getOrm(), actor, id.data);
  } catch (e) {
    tratar(e, `${BASE}/perfis`);
  }
  revalidatePath(BASE, "layout");
  voltar(`${BASE}/perfis`, "ok", "Rede removida, com os posts dela.");
}

// ───────── posts ─────────

const postSchema = z.object({
  perfilId: z.string().uuid("Escolha a rede do post."),
  data: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Informe o dia em que postou."),
  hora: z.string().regex(/^\d{2}:\d{2}$/, "Informe a hora em que postou."),
  formato: z.enum(postTipoEnum.enumValues, { error: "Escolha o formato." }),
  tema: z.string().max(140, "Tema muito longo (até 140 letras).").nullable(),
  link: z.string().url("O link precisa começar com https://").max(500).nullable(),
  alcance: numero,
  visualizacoes: numero,
  curtidas: numero,
  comentarios: numero,
  salvamentos: numero,
  compartilhamentos: numero,
  seguidoresGanhos: numero,
});

function lerPost(fd: FormData) {
  const r = postSchema.safeParse({
    perfilId: str(fd, "perfilId"),
    data: str(fd, "data"),
    hora: str(fd, "hora") || "12:00",
    formato: str(fd, "formato"),
    tema: str(fd, "tema") || null,
    link: str(fd, "link") || null,
    alcance: str(fd, "alcance"),
    visualizacoes: str(fd, "visualizacoes"),
    curtidas: str(fd, "curtidas"),
    comentarios: str(fd, "comentarios"),
    salvamentos: str(fd, "salvamentos"),
    compartilhamentos: str(fd, "compartilhamentos"),
    seguidoresGanhos: str(fd, "seguidoresGanhos"),
  });
  if (!r.success) return { erro: r.error.issues[0].message } as const;
  const { data, hora, ...resto } = r.data;
  // O Brasil não tem horário de verão desde 2019: São Paulo é sempre -03:00.
  const publicadoEm = new Date(`${data}T${hora}:00-03:00`);
  if (Number.isNaN(publicadoEm.getTime())) return { erro: "Data ou hora inválida." } as const;
  if (publicadoEm.getTime() > Date.now() + 60 * 60_000) return { erro: "A data do post não pode ser no futuro." } as const;
  return { dados: { ...resto, publicadoEm } } as const;
}

export async function registrarPost(fd: FormData) {
  const actor = await requireFerramenta("insights");
  const lido = lerPost(fd);
  if ("erro" in lido) voltar(`${BASE}/novo`, "erro", lido.erro!);
  const db = getOrm();
  if (!(await consumirCota(db, chaveDeLimite("insights-post", actor.id), 120, 60))) {
    voltar(`${BASE}/novo`, "erro", "Muitos registros seguidos. Espere um pouco e tente de novo.");
  }
  try {
    await criarPostInsights(db, actor, lido.dados);
  } catch (e) {
    tratar(e, `${BASE}/novo`);
  }
  revalidatePath(BASE, "layout");
  if (fd.get("depois") === "outro") voltar(`${BASE}/novo?perfil=${lido.dados.perfilId}`, "ok", "Post registrado! Pode mandar o próximo.");
  voltar(BASE, "ok", "Post registrado!");
}

export async function editarPost(fd: FormData) {
  const actor = await requireFerramenta("insights");
  const id = z.string().uuid().safeParse(str(fd, "id"));
  if (!id.success) voltar(BASE, "erro", "Post inválido.");
  const lido = lerPost(fd);
  if ("erro" in lido) voltar(`${BASE}/${id.data}`, "erro", lido.erro!);
  try {
    await atualizarPostInsights(getOrm(), actor, id.data, lido.dados);
  } catch (e) {
    tratar(e, `${BASE}/${id.data}`);
  }
  revalidatePath(BASE, "layout");
  voltar(BASE, "ok", "Post atualizado.");
}

export async function apagarPost(fd: FormData) {
  const actor = await requireFerramenta("insights");
  const id = z.string().uuid().safeParse(str(fd, "id"));
  if (!id.success) voltar(BASE, "erro", "Post inválido.");
  try {
    await apagarPostInsights(getOrm(), actor, id.data);
  } catch (e) {
    tratar(e, BASE);
  }
  revalidatePath(BASE, "layout");
  voltar(BASE, "ok", "Post apagado.");
}
