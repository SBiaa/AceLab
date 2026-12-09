import { createHash, randomBytes } from "node:crypto";
import { and, eq, gt, lt, sql } from "drizzle-orm";
import { headers } from "next/headers";
import { getOrm, tokensVerificacao, usuarios, type Db } from "@/db";
import { hashSenha, validarSenha } from "@/lib/senha";

/**
 * Link para CRIAR ou REDEFINIR a senha (convite, Raio-X, "esqueci minha senha").
 * O link não entra na conta: só deixa a pessoa escolher a senha. Guardamos só o hash do token,
 * ele vale uma vez e expira.
 */

const VALIDADE_MIN = 24 * 60;
const MAX_TOKENS_ATIVOS = 5;

export type MotivoLink = "convite" | "raio-x" | "recuperar";

const TEXTOS: Record<MotivoLink, { assunto: string; titulo: string; texto: string; botao: string }> = {
  convite: {
    assunto: "Crie sua senha de acesso à Ace",
    titulo: "Seu acesso está pronto",
    texto: "A Ace liberou a sua área. Clique no botão para escolher a sua senha e entrar.",
    botao: "Criar minha senha",
  },
  "raio-x": {
    assunto: "Crie sua senha para ver o seu Raio-X",
    titulo: "Seu Raio-X está pronto",
    texto: "Escolha uma senha para entrar e ver a sua nota e as 3 prioridades.",
    botao: "Criar senha e ver meu Raio-X",
  },
  recuperar: {
    assunto: "Redefinir sua senha da Ace",
    titulo: "Redefinir a senha",
    texto: "Recebemos um pedido para trocar a sua senha. Clique no botão para escolher uma nova.",
    botao: "Escolher nova senha",
  },
};

const hashToken = (t: string) => createHash("sha256").update(t).digest("hex");
const identificador = (email: string) => `senha:${email.trim().toLowerCase()}`;

function emailHtml(url: string, t: (typeof TEXTOS)[MotivoLink]) {
  return `<!doctype html><html lang="pt-BR"><body style="margin:0;background:#f8f5fb;font-family:Arial,Helvetica,sans-serif;color:#241e2e">
<div style="max-width:480px;margin:0 auto;padding:32px 20px">
  <p style="font-size:28px;margin:0 0 8px;color:#32045B">✦ Ace</p>
  <h1 style="font-size:22px;margin:0 0 12px;color:#32045B">${t.titulo}</h1>
  <p style="font-size:16px;line-height:1.5">${t.texto} O link vale por 24 horas e só funciona uma vez.</p>
  <p style="margin:28px 0"><a href="${url}" style="background:#32045B;color:#fff;text-decoration:none;padding:14px 24px;border-radius:999px;font-size:16px;font-weight:bold;display:inline-block">${t.botao}</a></p>
  <p style="font-size:13px;color:#5b5364;line-height:1.5">Se você não pediu isso, é só ignorar este e-mail. Sua senha atual continua valendo.</p>
</div></body></html>`;
}

async function origem(): Promise<string> {
  if (process.env.AUTH_URL) return process.env.AUTH_URL.replace(/\/$/, "");
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

/** Cria o token (guarda só o hash) e devolve o valor que vai no link. */
export async function criarTokenSenha(db: Db, email: string, agora = new Date()): Promise<string | null> {
  const id = identificador(email);
  await db.delete(tokensVerificacao).where(and(eq(tokensVerificacao.identifier, id), lt(tokensVerificacao.expires, agora)));
  const [{ n }] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(tokensVerificacao)
    .where(and(eq(tokensVerificacao.identifier, id), gt(tokensVerificacao.expires, agora)));
  if (n >= MAX_TOKENS_ATIVOS) return null;
  const token = randomBytes(32).toString("base64url");
  await db.insert(tokensVerificacao).values({
    identifier: id,
    token: hashToken(token),
    expires: new Date(agora.getTime() + VALIDADE_MIN * 60_000),
  });
  return token;
}

/** Troca a senha se o token for válido. O token é apagado na mesma operação (uso único). */
export async function definirSenhaComToken(
  db: Db,
  email: string,
  token: string,
  novaSenha: string,
  agora = new Date()
): Promise<{ ok: true; usuarioId: string } | { ok: false; erro: string }> {
  const invalido = { ok: false as const, erro: "Esse link já foi usado ou venceu. Peça um novo em “Esqueci minha senha”." };
  const problema = validarSenha(novaSenha);
  if (problema) return { ok: false, erro: problema };

  const apagados = await db
    .delete(tokensVerificacao)
    .where(
      and(
        eq(tokensVerificacao.identifier, identificador(email)),
        eq(tokensVerificacao.token, hashToken(token)),
        gt(tokensVerificacao.expires, agora)
      )
    )
    .returning({ identifier: tokensVerificacao.identifier });
  if (apagados.length === 0) return invalido;

  const [u] = await db
    .update(usuarios)
    .set({ senhaHash: await hashSenha(novaSenha) })
    .where(eq(usuarios.email, email.trim().toLowerCase()))
    .returning({ id: usuarios.id });
  if (!u) return invalido;
  return { ok: true, usuarioId: u.id };
}

/** Define a senha direto (uso do admin/scripts). */
export async function definirSenhaDireto(db: Db, email: string, senha: string): Promise<boolean> {
  const problema = validarSenha(senha);
  if (problema) throw new Error(problema);
  const r = await db
    .update(usuarios)
    .set({ senhaHash: await hashSenha(senha) })
    .where(eq(usuarios.email, email.trim().toLowerCase()))
    .returning({ id: usuarios.id });
  return r.length > 0;
}

/**
 * Envia o link de senha. Só envia para quem já está cadastrado; a tela é sempre a mesma
 * (não revela se o e-mail existe). Devolve true se o e-mail foi enviado (ou impresso no log em desenvolvimento).
 */
export async function enviarLinkDeSenha(email: string, motivo: MotivoLink, destino?: string | null): Promise<boolean> {
  try {
    const db = getOrm();
    const e = email.trim().toLowerCase();
    const [u] = await db.select({ id: usuarios.id }).from(usuarios).where(eq(usuarios.email, e)).limit(1);
    if (!u) return false;
    const token = await criarTokenSenha(db, e);
    if (!token) return false;

    const url = new URL("/entrar/definir-senha", await origem());
    url.searchParams.set("email", e);
    url.searchParams.set("token", token);
    if (destino) url.searchParams.set("voltar", destino);
    const link = url.toString();
    const t = TEXTOS[motivo];

    if (!process.env.RESEND_API_KEY || !process.env.EMAIL_FROM) {
      if (process.env.NODE_ENV === "production") throw new Error("RESEND_API_KEY/EMAIL_FROM não configuradas");
      console.log(`\n[auth] Link para criar/redefinir a senha de ${e} (modo desenvolvimento):\n${link}\n`);
      return true;
    }
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM,
        to: e,
        subject: t.assunto,
        html: emailHtml(link, t),
        text: `${t.texto}\n\n${link}\n\nO link vale 24 horas e só funciona uma vez.`,
      }),
    });
    if (!res.ok) throw new Error(`Falha ao enviar e-mail: ${res.status}`);
    return true;
  } catch (err) {
    console.error("Falha ao enviar link de senha", err);
    return false;
  }
}
