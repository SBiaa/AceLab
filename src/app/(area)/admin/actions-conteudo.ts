"use server";

/** Server Actions de conteúdo (Fase 2). Todas começam com requireAdmin(). */
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { z } from "zod";
import { getOrm } from "@/db";
import {
  campanhaMetricas,
  campanhas,
  indicadoresMes,
  plataformaEnum,
  postMetricas,
  postStatusEnum,
  postTipoEnum,
  posts,
} from "@/db/schema";
import { parseBRLToCentavos } from "@/lib/format";
import { METRICAS_POST } from "@/lib/metricas";
import { UploadError, enviarArquivo } from "@/lib/upload";
import { requireAdmin } from "@/server/session";

function voltar(path: string, tipo: "ok" | "erro", msg: string): never {
  redirect(`${path}${path.includes("?") ? "&" : "?"}${tipo}=${encodeURIComponent(msg)}`);
}
const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const opt = (fd: FormData, k: string) => str(fd, k) || null;
const uuid = z.string().uuid();
const dataIso = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data inválida");
const urlHttp = z.string().url().refine((u) => /^https?:\/\//i.test(u), "Links precisam começar com http:// ou https://");
const inteiro = (v: FormDataEntryValue | null) => {
  const n = Number(String(v ?? "").replace(/\./g, "").trim());
  return Number.isFinite(n) && n >= 0 ? Math.floor(n) : null;
};

function seguro(v: string | null, padrao: string) {
  return v && v.startsWith("/admin") ? v : padrao;
}

// ───────── posts ─────────

const postSchema = z.object({
  empresaId: uuid,
  campanhaId: uuid.nullable(),
  tipo: z.enum(postTipoEnum.enumValues),
  plataforma: z.enum(plataformaEnum.enumValues),
  status: z.enum(postStatusEnum.enumValues),
  titulo: z.string().max(160).nullable(),
  legenda: z.string().max(5000).nullable(),
  dataPrevista: dataIso.nullable(),
  dataPublicada: dataIso.nullable(),
  link: urlHttp.nullable(),
});

async function lerPost(fd: FormData, atuais?: { midiaUrl: string | null; printUrl: string | null }) {
  const p = postSchema.safeParse({
    empresaId: str(fd, "empresaId"),
    campanhaId: opt(fd, "campanhaId"),
    tipo: str(fd, "tipo") || "feed",
    plataforma: str(fd, "plataforma") || "instagram",
    status: str(fd, "status") || "rascunho",
    titulo: opt(fd, "titulo"),
    legenda: opt(fd, "legenda"),
    dataPrevista: opt(fd, "dataPrevista"),
    dataPublicada: opt(fd, "dataPublicada"),
    link: opt(fd, "link"),
  });
  if (!p.success) return { erro: p.error.issues[0]?.message ?? "Dados inválidos" } as const;
  if (p.data.status === "publicado" && !p.data.dataPublicada) return { erro: "Posts publicados precisam da data de publicação." } as const;

  let midiaUrl = atuais?.midiaUrl ?? null;
  let printUrl = atuais?.printUrl ?? null;
  const urlMidia = opt(fd, "midiaUrl");
  const urlPrint = opt(fd, "printUrl");
  // Link preenchido substitui o atual; em branco mantém o que já existe.
  if (urlMidia) midiaUrl = urlMidia;
  if (urlPrint) printUrl = urlPrint;
  for (const u of [midiaUrl, printUrl]) {
    if (u && !urlHttp.safeParse(u).success) return { erro: "Links de mídia precisam começar com http:// ou https://" } as const;
  }
  try {
    const arqMidia = fd.get("midiaArquivo");
    const arqPrint = fd.get("printArquivo");
    if (arqMidia instanceof File && arqMidia.size > 0) midiaUrl = await enviarArquivo(arqMidia, "posts");
    if (arqPrint instanceof File && arqPrint.size > 0) printUrl = await enviarArquivo(arqPrint, "prints");
  } catch (e) {
    if (e instanceof UploadError) return { erro: e.message } as const;
    throw e;
  }
  return { ok: { ...p.data, midiaUrl, printUrl } } as const;
}

export async function criarPost(fd: FormData) {
  await requireAdmin();
  const back = seguro(str(fd, "voltar"), "/admin/posts");
  const r = await lerPost(fd);
  if ("erro" in r) voltar(back, "erro", r.erro ?? "Dados inválidos");
  await getOrm().insert(posts).values(r.ok);
  revalidatePath("/admin", "layout");
  voltar(back, "ok", "Post cadastrado");
}

export async function atualizarPost(fd: FormData) {
  await requireAdmin();
  const id = uuid.parse(str(fd, "id"));
  const back = seguro(str(fd, "voltar"), "/admin/posts");
  const db = getOrm();
  const [atual] = await db.select().from(posts).where(eq(posts.id, id)).limit(1);
  if (!atual) voltar(back, "erro", "Post não encontrado");
  const r = await lerPost(fd, { midiaUrl: atual.midiaUrl, printUrl: atual.printUrl });
  if ("erro" in r) voltar(back, "erro", r.erro ?? "Dados inválidos");
  await db.update(posts).set(r.ok).where(eq(posts.id, id));
  revalidatePath("/admin", "layout");
  revalidatePath("/cliente", "layout");
  voltar(back, "ok", "Post atualizado");
}

export async function excluirPost(fd: FormData) {
  await requireAdmin();
  const back = seguro(str(fd, "voltar"), "/admin/posts");
  await getOrm().delete(posts).where(eq(posts.id, uuid.parse(str(fd, "id"))));
  revalidatePath("/admin", "layout");
  revalidatePath("/cliente", "layout");
  voltar(back, "ok", "Post excluído");
}

// ───────── rotina semanal: métricas em lote ─────────

/**
 * Campos: `ids` (vários, um por linha), `m__<postId>__<metrica>` e `ok__<postId>` (conferido sem mudança).
 * Cada atualização vira um NOVO registro (histórico). Só grava se algo mudou ou se marcado como conferido.
 */
export async function salvarMetricasPosts(fd: FormData) {
  await requireAdmin();
  const back = seguro(str(fd, "voltar"), "/admin/rotina-semanal");
  const ids = fd.getAll("ids").map(String).filter((i) => uuid.safeParse(i).success);
  if (ids.length === 0) voltar(back, "erro", "Nada para salvar");
  const db = getOrm();

  const existentes = await db.select({ id: posts.id }).from(posts).where(eq(posts.status, "publicado"));
  const validos = new Set(existentes.map((e) => e.id));
  let gravados = 0;

  for (const id of ids) {
    if (!validos.has(id)) continue;
    const [ultima] = await db.select().from(postMetricas).where(eq(postMetricas.postId, id)).orderBy(desc(postMetricas.coletadoEm)).limit(1);
    const novo: Record<string, number> = {};
    let mudou = !ultima;
    for (const m of METRICAS_POST) {
      const digitado = inteiro(fd.get(`m__${id}__${m.key}`));
      const antes = ultima ? ultima[m.key] : 0;
      novo[m.key] = digitado ?? antes;
      if (novo[m.key] !== antes) mudou = true;
    }
    const conferido = fd.get(`ok__${id}`) === "on";
    if (!mudou && !conferido) continue;
    if (!ultima && !conferido && Object.values(novo).every((v) => v === 0)) continue; // linha em branco
    await db.insert(postMetricas).values({ postId: id, ...(novo as Record<(typeof METRICAS_POST)[number]["key"], number>) });
    gravados++;
  }
  revalidatePath("/admin", "layout");
  revalidatePath("/cliente", "layout");
  voltar(back, "ok", gravados === 0 ? "Nenhuma mudança para salvar." : `${gravados} post(s) atualizado(s).`);
}

// ───────── campanhas ─────────

const campanhaSchema = z.object({
  empresaId: uuid,
  nome: z.string().min(2, "Informe o nome da campanha").max(160),
  objetivo: z.string().max(300).nullable(),
  plataforma: z.enum(plataformaEnum.enumValues),
  inicio: dataIso.nullable(),
  fim: dataIso.nullable(),
  verbaCentavos: z.number().int().min(0).nullable(),
  status: z.enum(["planejada", "ativa", "pausada", "encerrada"]),
});

function lerCampanha(fd: FormData) {
  const v = opt(fd, "verba");
  const verba = v === null ? null : parseBRLToCentavos(v);
  if (v !== null && verba === null) return { erro: "Verba inválida" } as const;
  const p = campanhaSchema.safeParse({
    empresaId: str(fd, "empresaId"),
    nome: str(fd, "nome"),
    objetivo: opt(fd, "objetivo"),
    plataforma: str(fd, "plataforma") || "instagram",
    inicio: opt(fd, "inicio"),
    fim: opt(fd, "fim"),
    verbaCentavos: verba,
    status: str(fd, "status") || "ativa",
  });
  return p.success ? ({ ok: p.data } as const) : ({ erro: p.error.issues[0]?.message ?? "Dados inválidos" } as const);
}

export async function criarCampanha(fd: FormData) {
  await requireAdmin();
  const back = seguro(str(fd, "voltar"), "/admin/campanhas");
  const r = lerCampanha(fd);
  if ("erro" in r) voltar(back, "erro", r.erro ?? "Dados inválidos");
  await getOrm().insert(campanhas).values(r.ok);
  revalidatePath("/admin", "layout");
  voltar(back, "ok", "Campanha criada");
}

export async function atualizarCampanha(fd: FormData) {
  await requireAdmin();
  const back = seguro(str(fd, "voltar"), "/admin/campanhas");
  const r = lerCampanha(fd);
  if ("erro" in r) voltar(back, "erro", r.erro ?? "Dados inválidos");
  await getOrm().update(campanhas).set(r.ok).where(eq(campanhas.id, uuid.parse(str(fd, "id"))));
  revalidatePath("/admin", "layout");
  revalidatePath("/cliente", "layout");
  voltar(back, "ok", "Campanha atualizada");
}

/** Campos: `ids`, e por campanha `c__<id>__investido|alcance|cliques|conversas|leads` + `ok__<id>`. */
export async function salvarMetricasCampanhas(fd: FormData) {
  await requireAdmin();
  const back = seguro(str(fd, "voltar"), "/admin/rotina-semanal");
  const ids = fd.getAll("ids").map(String).filter((i) => uuid.safeParse(i).success);
  const db = getOrm();
  let gravados = 0;
  for (const id of ids) {
    const [ultima] = await db.select().from(campanhaMetricas).where(eq(campanhaMetricas.campanhaId, id)).orderBy(desc(campanhaMetricas.coletadoEm)).limit(1);
    const inv = str(fd, `c__${id}__investido`);
    const investidoCentavos = inv === "" ? (ultima?.investidoCentavos ?? 0) : (parseBRLToCentavos(inv) ?? ultima?.investidoCentavos ?? 0);
    const alcance = inteiro(fd.get(`c__${id}__alcance`)) ?? ultima?.alcance ?? 0;
    const cliques = inteiro(fd.get(`c__${id}__cliques`)) ?? ultima?.cliques ?? 0;
    const conversasWhatsapp = inteiro(fd.get(`c__${id}__conversas`)) ?? ultima?.conversasWhatsapp ?? 0;
    const leads = inteiro(fd.get(`c__${id}__leads`)) ?? ultima?.leads ?? 0;
    const mudou =
      !ultima ||
      ultima.investidoCentavos !== investidoCentavos ||
      ultima.alcance !== alcance ||
      ultima.cliques !== cliques ||
      ultima.conversasWhatsapp !== conversasWhatsapp ||
      ultima.leads !== leads;
    const conferido = fd.get(`ok__${id}`) === "on";
    if (!mudou && !conferido) continue;
    if (!ultima && !conferido && investidoCentavos + alcance + cliques + conversasWhatsapp + leads === 0) continue;
    await db.insert(campanhaMetricas).values({ campanhaId: id, investidoCentavos, alcance, cliques, conversasWhatsapp, leads });
    gravados++;
  }
  revalidatePath("/admin", "layout");
  revalidatePath("/cliente", "layout");
  voltar(back, "ok", gravados === 0 ? "Nenhuma mudança para salvar." : `${gravados} campanha(s) atualizada(s).`);
}

// ───────── indicadores do mês ─────────

export async function salvarIndicadores(fd: FormData) {
  await requireAdmin();
  const empresaId = uuid.parse(str(fd, "empresaId"));
  const mes = str(fd, "mes");
  const back = seguro(str(fd, "voltar"), `/admin/indicadores?empresa=${empresaId}&mes=${mes}`);
  if (!/^\d{4}-\d{2}$/.test(mes)) voltar(back, "erro", "Escolha o mês");
  const nota = opt(fd, "nota");
  const notaNum = nota === null ? null : Number(nota.replace(",", "."));
  if (notaNum !== null && (!Number.isFinite(notaNum) || notaNum < 0 || notaNum > 5)) voltar(back, "erro", "A nota do Google vai de 0 a 5");
  const n = (k: string) => {
    const v = opt(fd, k);
    return v === null ? null : inteiro(v);
  };
  const valores = {
    seguidores: n("seguidores"),
    avaliacoesGoogle: n("avaliacoesGoogle"),
    notaGoogle: notaNum === null ? null : Math.round(notaNum * 10),
    cliquesWhatsapp: n("cliquesWhatsapp"),
    agendamentos: n("agendamentos"),
    observacao: opt(fd, "observacao"),
    atualizadoEm: new Date(),
  };
  const competencia = `${mes}-01`;
  await getOrm()
    .insert(indicadoresMes)
    .values({ empresaId, competencia, ...valores })
    .onConflictDoUpdate({ target: [indicadoresMes.empresaId, indicadoresMes.competencia], set: valores });
  revalidatePath("/cliente", "layout");
  voltar(back, "ok", "Indicadores salvos");
}

