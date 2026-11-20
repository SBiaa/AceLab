import { signIn } from "@/auth";
import { getOrm } from "@/db";
import { chaveDeLimite, consumirCota, ipDaRequisicao } from "@/lib/limites";
import { verificarTurnstile } from "@/lib/turnstile";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export type Contato = { nome: string; email: string; telefone: string };

export function lerContato(fd: FormData): { ok: true; contato: Contato } | { ok: false; erro: string } {
  const nome = String(fd.get("nome") ?? "").trim();
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  const telefone = String(fd.get("telefone") ?? "").trim();
  if (nome.length < 2) return { ok: false, erro: "Qual é o seu nome?" };
  if (!EMAIL.test(email) || email.length > 160) return { ok: false, erro: "Esse e-mail não parece certo. Confere e tenta de novo?" };
  if (telefone.replace(/\D/g, "").length < 10) return { ok: false, erro: "Esse WhatsApp parece incompleto. Põe com DDD, tá?" };
  if (fd.get("consentimento") !== "on") return { ok: false, erro: "Para continuar, aceite a política de privacidade." };
  return { ok: true, contato: { nome, email, telefone } };
}

/**
 * Proteção das ações públicas (cadastro e Raio-X):
 * 1) campo-isca (robôs preenchem), 2) Turnstile, 3) limite por IP e por e-mail (só hashes no banco).
 * Mensagens genéricas: não dizem qual regra barrou.
 */
export async function protegerAcaoPublica(fd: FormData, acao: string, email: string | null): Promise<{ ok: true } | { ok: false; erro: string }> {
  if (String(fd.get("website") ?? "") !== "") return { ok: false, erro: "Não foi possível enviar. Tente de novo." }; // honeypot
  const ip = await ipDaRequisicao();
  const token = String(fd.get("cf-turnstile-response") ?? "") || null;
  if (!(await verificarTurnstile(token, ip))) {
    return { ok: false, erro: "Não conseguimos confirmar que você é uma pessoa. Atualize a página e tente de novo." };
  }
  const db = getOrm();
  const porIp = await consumirCota(db, chaveDeLimite(`${acao}:ip`, ip ?? "desconhecido"), 8, 60);
  const porEmail = email ? await consumirCota(db, chaveDeLimite(`${acao}:email`, email), 4, 60) : true;
  if (!porIp || !porEmail) return { ok: false, erro: "Muitas tentativas seguidas. Espere um pouco e tente de novo." };
  return { ok: true };
}

/** Envia o link mágico (a resposta da tela é sempre a mesma, exista o e-mail ou não). */
export async function enviarLinkDeAcesso(email: string, destino: string): Promise<void> {
  try {
    await signIn("resend", { email, redirect: false, redirectTo: destino });
  } catch (err) {
    console.error("Falha ao enviar link de acesso", err);
  }
}
