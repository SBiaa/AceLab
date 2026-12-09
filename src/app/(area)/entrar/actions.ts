"use server";

import { AuthError } from "next-auth";
import { redirect } from "next/navigation";
import { signIn } from "@/auth";
import { getOrm } from "@/db";
import { destinoSeguro } from "@/lib/destino";
import { chaveDeLimite, consumirCota, ipDaRequisicao } from "@/lib/limites";
import { definirSenhaComToken, enviarLinkDeSenha } from "@/server/senha-link";

export type LoginState = { erro?: string };

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MSG_ERRADO = "E-mail ou senha incorretos. Confere e tenta de novo?";
const MSG_MUITAS = "Muitas tentativas seguidas. Espere uns minutos e tente de novo.";

export async function entrar(_prev: LoginState, fd: FormData): Promise<LoginState> {
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  const senha = String(fd.get("senha") ?? "");
  if (!EMAIL.test(email) || email.length > 160 || !senha) return { erro: MSG_ERRADO };

  // Freio contra tentativa em massa: por e-mail e por IP (só hashes no banco).
  const db = getOrm();
  const ip = await ipDaRequisicao();
  const livreEmail = await consumirCota(db, chaveDeLimite("login:email", email), 10, 15);
  const livreIp = await consumirCota(db, chaveDeLimite("login:ip", ip ?? "desconhecido"), 40, 15);
  if (!livreEmail || !livreIp) return { erro: MSG_MUITAS };

  try {
    await signIn("credentials", { email, senha, redirect: false });
  } catch (err) {
    if (err instanceof AuthError) return { erro: MSG_ERRADO };
    throw err;
  }
  redirect(destinoSeguro(fd.get("voltar")) ?? "/entrar"); // /entrar manda cada papel para a sua área
}

/** "Esqueci minha senha": a resposta é sempre a mesma, exista o e-mail ou não. */
export async function pedirNovaSenha(_prev: LoginState, fd: FormData): Promise<LoginState> {
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  if (!EMAIL.test(email) || email.length > 160) return { erro: "Esse e-mail não parece certo. Confere e tenta de novo?" };

  const db = getOrm();
  const ip = await ipDaRequisicao();
  const livreEmail = await consumirCota(db, chaveDeLimite("recuperar:email", email), 3, 60);
  const livreIp = await consumirCota(db, chaveDeLimite("recuperar:ip", ip ?? "desconhecido"), 10, 60);
  if (livreEmail && livreIp) await enviarLinkDeSenha(email, "recuperar");
  redirect("/entrar/verifique");
}

/** Tela do link do e-mail: escolhe a senha, entra na conta e vai para o destino. */
export async function criarSenha(_prev: LoginState, fd: FormData): Promise<LoginState> {
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  const token = String(fd.get("token") ?? "");
  const senha = String(fd.get("senha") ?? "");
  if (senha !== String(fd.get("confirmar") ?? "")) return { erro: "As duas senhas precisam ser iguais." };

  const r = await definirSenhaComToken(getOrm(), email, token, senha);
  if (!r.ok) return { erro: r.erro };
  try {
    await signIn("credentials", { email, senha, redirect: false });
  } catch (err) {
    if (err instanceof AuthError) redirect("/entrar"); // senha criada; é só entrar
    throw err;
  }
  redirect(destinoSeguro(fd.get("voltar")) ?? "/entrar");
}
