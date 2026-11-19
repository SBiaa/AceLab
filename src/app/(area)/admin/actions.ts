"use server";

/**
 * Server Actions do painel admin. TODAS começam com requireAdmin() — a checagem é no servidor,
 * independente de a tela esconder ou não o botão.
 */
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, eq, gte, isNull, lte, or, inArray } from "drizzle-orm";
import { z } from "zod";
import { signIn } from "@/auth";
import { getOrm } from "@/db";
import {
  assinaturaExtras,
  assinaturas,
  empresaUsuarios,
  empresas,
  faturas,
  planoItemTipoEnum,
  planoItens,
  planos,
  usuarios,
} from "@/db/schema";
import { parseBRLToCentavos, vencimentoDaCompetencia } from "@/lib/format";
import { pixDaAce } from "@/lib/pix";
import { requireAdmin } from "@/server/session";

// ───────── utilidades ─────────

function voltar(path: string, tipo: "ok" | "erro", msg: string): never {
  const sep = path.includes("?") ? "&" : "?";
  redirect(`${path}${sep}${tipo}=${encodeURIComponent(msg)}`);
}

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const opt = (fd: FormData, k: string) => str(fd, k) || null;
const dinheiro = (fd: FormData, k: string) => parseBRLToCentavos(str(fd, k));

const data = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data inválida");
const httpUrl = z
  .string()
  .url()
  .refine((u) => /^https?:\/\//i.test(u), "O link precisa começar com http:// ou https://");
const uuid = z.string().uuid();
const tipoItem = z.enum(planoItemTipoEnum.enumValues);

function primeiroErro(e: z.ZodError) {
  return e.issues[0]?.message ?? "Dados inválidos";
}

// ───────── empresas ─────────

const empresaSchema = z.object({
  nome: z.string().min(2, "Informe o nome da empresa").max(160),
  segmento: z.string().max(160).nullable(),
  instagram: z.string().max(120).nullable(),
  googleUrl: z.string().max(400).nullable(),
  whatsapp: z.string().max(40).nullable(),
  logoUrl: z.string().max(400).nullable(),
  status: z.enum(["ativa", "pausada", "encerrada"]),
});

function lerEmpresa(fd: FormData) {
  return empresaSchema.safeParse({
    nome: str(fd, "nome"),
    segmento: opt(fd, "segmento"),
    instagram: opt(fd, "instagram"),
    googleUrl: opt(fd, "googleUrl"),
    whatsapp: opt(fd, "whatsapp"),
    logoUrl: opt(fd, "logoUrl"),
    status: str(fd, "status") || "ativa",
  });
}

export async function criarEmpresa(fd: FormData) {
  await requireAdmin();
  const p = lerEmpresa(fd);
  if (!p.success) voltar("/admin/empresas", "erro", primeiroErro(p.error));
  const [e] = await getOrm().insert(empresas).values(p.data).returning({ id: empresas.id });
  revalidatePath("/admin/empresas");
  redirect(`/admin/empresas/${e.id}?ok=${encodeURIComponent("Empresa criada")}`);
}

export async function atualizarEmpresa(fd: FormData) {
  await requireAdmin();
  const id = uuid.parse(str(fd, "id"));
  const back = `/admin/empresas/${id}`;
  const p = lerEmpresa(fd);
  if (!p.success) voltar(back, "erro", primeiroErro(p.error));
  await getOrm().update(empresas).set(p.data).where(eq(empresas.id, id));
  revalidatePath(back);
  voltar(back, "ok", "Empresa atualizada");
}

// ───────── usuários (convite) ─────────

async function enviarConvite(email: string) {
  try {
    await signIn("resend", { email, redirect: false, redirectTo: "/cliente" });
    return true;
  } catch (err) {
    console.error("Falha ao enviar convite", err);
    return false;
  }
}

export async function convidarUsuario(fd: FormData) {
  await requireAdmin();
  const empresaId = uuid.parse(str(fd, "empresaId"));
  const back = `/admin/empresas/${empresaId}`;
  const email = z.string().email("E-mail inválido").max(160).safeParse(str(fd, "email").toLowerCase());
  if (!email.success) voltar(back, "erro", primeiroErro(email.error));
  const nome = opt(fd, "nome");
  const telefone = opt(fd, "telefone");
  const db = getOrm();

  let [u] = await db.select().from(usuarios).where(eq(usuarios.email, email.data)).limit(1);
  if (u && u.papel === "admin") voltar(back, "erro", "Esse e-mail pertence a um admin.");
  if (!u) {
    [u] = await db.insert(usuarios).values({ email: email.data, name: nome, telefone, papel: "cliente" }).returning();
  } else if (u.papel === "lead") {
    // Lead que virou cliente: o mesmo login passa a ver a área do cliente.
    await db.update(usuarios).set({ papel: "cliente", name: u.name ?? nome }).where(eq(usuarios.id, u.id));
  }
  await db.insert(empresaUsuarios).values({ empresaId, usuarioId: u.id }).onConflictDoNothing();

  const enviou = await enviarConvite(email.data);
  if (enviou) await db.update(usuarios).set({ convidadoEm: new Date() }).where(eq(usuarios.id, u.id));
  revalidatePath(back);
  voltar(back, enviou ? "ok" : "erro", enviou ? `Convite enviado para ${email.data}` : "Usuário vinculado, mas o e-mail não foi enviado. Tente reenviar.");
}

export async function reenviarConvite(fd: FormData) {
  await requireAdmin();
  const empresaId = uuid.parse(str(fd, "empresaId"));
  const usuarioId = uuid.parse(str(fd, "usuarioId"));
  const back = `/admin/empresas/${empresaId}`;
  const db = getOrm();
  const [v] = await db
    .select({ email: usuarios.email })
    .from(empresaUsuarios)
    .innerJoin(usuarios, eq(usuarios.id, empresaUsuarios.usuarioId))
    .where(and(eq(empresaUsuarios.empresaId, empresaId), eq(empresaUsuarios.usuarioId, usuarioId)))
    .limit(1);
  if (!v) voltar(back, "erro", "Usuário não encontrado nesta empresa.");
  const ok = await enviarConvite(v.email);
  if (ok) await db.update(usuarios).set({ convidadoEm: new Date() }).where(eq(usuarios.id, usuarioId));
  voltar(back, ok ? "ok" : "erro", ok ? "Convite reenviado" : "Não consegui enviar o e-mail.");
}

export async function desvincularUsuario(fd: FormData) {
  await requireAdmin();
  const empresaId = uuid.parse(str(fd, "empresaId"));
  const usuarioId = uuid.parse(str(fd, "usuarioId"));
  await getOrm()
    .delete(empresaUsuarios)
    .where(and(eq(empresaUsuarios.empresaId, empresaId), eq(empresaUsuarios.usuarioId, usuarioId)));
  revalidatePath(`/admin/empresas/${empresaId}`);
  voltar(`/admin/empresas/${empresaId}`, "ok", "Usuário desvinculado");
}

// ───────── planos e itens ─────────

const planoSchema = z.object({
  nome: z.string().min(2, "Informe o nome do plano").max(80),
  precoMensalCentavos: z.number().int().min(0),
  descricao: z.string().max(500).nullable(),
  ordem: z.number().int().min(0).max(999),
  ativo: z.boolean(),
});

function lerPlano(fd: FormData) {
  const preco = dinheiro(fd, "preco");
  if (preco === null) return { success: false as const, error: new z.ZodError([{ code: "custom", path: ["preco"], message: "Valor inválido" }]) };
  return planoSchema.safeParse({
    nome: str(fd, "nome"),
    precoMensalCentavos: preco,
    descricao: opt(fd, "descricao"),
    ordem: Number(str(fd, "ordem") || 0),
    ativo: fd.get("ativo") === "on",
  });
}

export async function criarPlano(fd: FormData) {
  await requireAdmin();
  const p = lerPlano(fd);
  if (!p.success) voltar("/admin/planos", "erro", primeiroErro(p.error));
  const [row] = await getOrm().insert(planos).values(p.data).returning({ id: planos.id });
  revalidatePath("/admin/planos");
  redirect(`/admin/planos/${row.id}?ok=${encodeURIComponent("Plano criado")}`);
}

export async function atualizarPlano(fd: FormData) {
  await requireAdmin();
  const id = uuid.parse(str(fd, "id"));
  const back = `/admin/planos/${id}`;
  const p = lerPlano(fd);
  if (!p.success) voltar(back, "erro", primeiroErro(p.error));
  await getOrm().update(planos).set(p.data).where(eq(planos.id, id));
  revalidatePath(back);
  voltar(back, "ok", "Plano atualizado");
}

export async function adicionarItemPlano(fd: FormData) {
  await requireAdmin();
  const planoId = uuid.parse(str(fd, "planoId"));
  const back = `/admin/planos/${planoId}`;
  const tipo = tipoItem.safeParse(str(fd, "tipo"));
  if (!tipo.success) voltar(back, "erro", "Escolha o tipo do item");
  const q = str(fd, "quantidade");
  const quantidade = q === "" ? null : Number(q);
  if (quantidade !== null && (!Number.isInteger(quantidade) || quantidade < 0)) voltar(back, "erro", "Quantidade inválida");
  await getOrm().insert(planoItens).values({ planoId, tipo: tipo.data, quantidadeMes: quantidade, descricao: opt(fd, "descricao") });
  revalidatePath(back);
  voltar(back, "ok", "Item adicionado");
}

export async function removerItemPlano(fd: FormData) {
  await requireAdmin();
  const planoId = uuid.parse(str(fd, "planoId"));
  await getOrm().delete(planoItens).where(and(eq(planoItens.id, uuid.parse(str(fd, "itemId"))), eq(planoItens.planoId, planoId)));
  revalidatePath(`/admin/planos/${planoId}`);
  voltar(`/admin/planos/${planoId}`, "ok", "Item removido");
}

// ───────── assinaturas e extras ─────────

const assinaturaSchema = z.object({
  planoId: z.string().uuid().nullable(),
  valorAcordadoCentavos: z.number().int().min(0),
  inicio: data,
  fim: data.nullable(),
  diaVencimento: z.number().int().min(1).max(31),
  status: z.enum(["ativa", "teste", "pausada", "encerrada"]),
  condicaoEspecial: z.string().max(500).nullable(),
  contratoUrl: httpUrl.nullable(),
});

function lerAssinatura(fd: FormData) {
  const valor = dinheiro(fd, "valor");
  if (valor === null) return { success: false as const, error: new z.ZodError([{ code: "custom", path: ["valor"], message: "Valor inválido" }]) };
  return assinaturaSchema.safeParse({
    planoId: opt(fd, "planoId"),
    valorAcordadoCentavos: valor,
    inicio: str(fd, "inicio"),
    fim: opt(fd, "fim"),
    diaVencimento: Number(str(fd, "diaVencimento") || 10),
    status: str(fd, "status") || "ativa",
    condicaoEspecial: opt(fd, "condicaoEspecial"),
    contratoUrl: opt(fd, "contratoUrl"),
  });
}

export async function criarAssinatura(fd: FormData) {
  await requireAdmin();
  const empresaId = uuid.parse(str(fd, "empresaId"));
  const back = `/admin/empresas/${empresaId}`;
  const p = lerAssinatura(fd);
  if (!p.success) voltar(back, "erro", primeiroErro(p.error));
  await getOrm().insert(assinaturas).values({ ...p.data, empresaId });
  revalidatePath(back);
  voltar(back, "ok", "Assinatura criada");
}

export async function atualizarAssinatura(fd: FormData) {
  await requireAdmin();
  const id = uuid.parse(str(fd, "id"));
  const empresaId = uuid.parse(str(fd, "empresaId"));
  const back = `/admin/empresas/${empresaId}`;
  const p = lerAssinatura(fd);
  if (!p.success) voltar(back, "erro", primeiroErro(p.error));
  await getOrm().update(assinaturas).set(p.data).where(and(eq(assinaturas.id, id), eq(assinaturas.empresaId, empresaId)));
  revalidatePath(back);
  voltar(back, "ok", "Assinatura atualizada");
}

export async function adicionarExtra(fd: FormData) {
  await requireAdmin();
  const assinaturaId = uuid.parse(str(fd, "assinaturaId"));
  const empresaId = uuid.parse(str(fd, "empresaId"));
  const back = `/admin/empresas/${empresaId}`;
  const tipo = tipoItem.safeParse(str(fd, "tipo"));
  const valor = dinheiro(fd, "valor") ?? 0;
  const quantidade = Number(str(fd, "quantidade") || 1);
  if (!tipo.success || !Number.isInteger(quantidade) || quantidade < 1) voltar(back, "erro", "Confira o tipo e a quantidade do extra");
  await getOrm().insert(assinaturaExtras).values({ assinaturaId, tipo: tipo.data!, quantidade, valorCentavos: valor, descricao: opt(fd, "descricao") });
  revalidatePath(back);
  voltar(back, "ok", "Extra adicionado");
}

export async function removerExtra(fd: FormData) {
  await requireAdmin();
  const empresaId = uuid.parse(str(fd, "empresaId"));
  await getOrm().delete(assinaturaExtras).where(eq(assinaturaExtras.id, uuid.parse(str(fd, "extraId"))));
  revalidatePath(`/admin/empresas/${empresaId}`);
  voltar(`/admin/empresas/${empresaId}`, "ok", "Extra removido");
}

// ───────── faturas ─────────

/** "Gerar faturas do mês": uma por assinatura vigente; é seguro clicar de novo (não duplica). */
export async function gerarFaturasDoMes(fd: FormData) {
  await requireAdmin();
  const mes = str(fd, "mes"); // YYYY-MM
  if (!/^\d{4}-\d{2}$/.test(mes)) voltar("/admin", "erro", "Escolha o mês");
  const competencia = `${mes}-01`;
  const fimDoMes = vencimentoDaCompetencia(competencia, 31);
  const db = getOrm();

  const subs = await db
    .select({ a: assinaturas, plano: planos.nome, empresa: empresas.nome })
    .from(assinaturas)
    .innerJoin(empresas, eq(empresas.id, assinaturas.empresaId))
    .leftJoin(planos, eq(planos.id, assinaturas.planoId))
    .where(
      and(
        inArray(assinaturas.status, ["ativa", "teste"]),
        lte(assinaturas.inicio, fimDoMes),
        or(isNull(assinaturas.fim), gte(assinaturas.fim, competencia))
      )
    );

  let criadas = 0;
  for (const { a, plano } of subs) {
    const [m, y] = [mes.slice(5), mes.slice(0, 4)];
    const rows = await db
      .insert(faturas)
      .values({
        assinaturaId: a.id,
        competencia,
        descricao: `Mensalidade ${plano ?? "personalizada"} — ${m}/${y}`,
        valorCentavos: a.valorAcordadoCentavos,
        vencimento: vencimentoDaCompetencia(competencia, a.diaVencimento),
        pixCopiaCola: pixDaAce(a.valorAcordadoCentavos, `ACE${y}${m}${a.id.slice(0, 8)}`),
      })
      .onConflictDoNothing({ target: [faturas.assinaturaId, faturas.competencia] })
      .returning({ id: faturas.id });
    criadas += rows.length;
  }
  revalidatePath("/admin", "layout");
  voltar("/admin/faturas", "ok", criadas === 0 ? "Nenhuma fatura nova: já estavam todas geradas." : `${criadas} fatura(s) gerada(s) para ${m2(mes)}.`);
}
const m2 = (mes: string) => `${mes.slice(5)}/${mes.slice(0, 4)}`;

export async function atualizarFatura(fd: FormData) {
  await requireAdmin();
  const id = uuid.parse(str(fd, "id"));
  const back = str(fd, "voltar").startsWith("/admin") ? str(fd, "voltar") : "/admin/faturas";
  const valor = dinheiro(fd, "valor");
  const venc = data.safeParse(str(fd, "vencimento"));
  const comprovante = opt(fd, "comprovanteUrl");
  if (valor === null || !venc.success) voltar(back, "erro", "Confira o valor e o vencimento");
  if (comprovante && !httpUrl.safeParse(comprovante).success) voltar(back, "erro", "O link do comprovante precisa começar com http:// ou https://");
  const descricao = str(fd, "descricao");
  if (!descricao) voltar(back, "erro", "Informe a descrição");
  await getOrm()
    .update(faturas)
    .set({
      descricao,
      valorCentavos: valor!,
      vencimento: venc.data!,
      pixCopiaCola: opt(fd, "pixCopiaCola"),
      comprovanteUrl: comprovante,
    })
    .where(eq(faturas.id, id));
  revalidatePath("/admin/faturas");
  voltar(back, "ok", "Fatura atualizada");
}

export async function marcarFaturaPaga(fd: FormData) {
  await requireAdmin();
  const id = uuid.parse(str(fd, "id"));
  await getOrm().update(faturas).set({ status: "paga", pagoEm: new Date() }).where(eq(faturas.id, id));
  revalidatePath("/admin", "layout");
  revalidatePath("/cliente", "layout");
  voltar(str(fd, "voltar").startsWith("/admin") ? str(fd, "voltar") : "/admin/faturas", "ok", "Fatura marcada como paga");
}

export async function reabrirFatura(fd: FormData) {
  await requireAdmin();
  await getOrm().update(faturas).set({ status: "pendente", pagoEm: null }).where(eq(faturas.id, uuid.parse(str(fd, "id"))));
  revalidatePath("/admin", "layout");
  revalidatePath("/cliente", "layout");
  voltar(str(fd, "voltar").startsWith("/admin") ? str(fd, "voltar") : "/admin/faturas", "ok", "Fatura reaberta");
}

export async function cancelarFatura(fd: FormData) {
  await requireAdmin();
  await getOrm().update(faturas).set({ status: "cancelada" }).where(eq(faturas.id, uuid.parse(str(fd, "id"))));
  revalidatePath("/admin", "layout");
  revalidatePath("/cliente", "layout");
  voltar(str(fd, "voltar").startsWith("/admin") ? str(fd, "voltar") : "/admin/faturas", "ok", "Fatura cancelada");
}
