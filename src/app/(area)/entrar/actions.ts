"use server";

import { redirect } from "next/navigation";
import { signIn } from "@/auth";

export type LoginState = { erro?: string };

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Só aceita voltar para dentro da área (evita redirecionamento para sites externos). */
function destinoSeguro(v: FormDataEntryValue | null): string {
  const s = typeof v === "string" ? v : "";
  return /^\/(cliente|admin)(\/[\w\-/]*)?$/.test(s) ? s : "/entrar";
}

export async function pedirLink(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (!EMAIL.test(email) || email.length > 160) {
    return { erro: "Esse e-mail não parece certo. Confere e tenta de novo?" };
  }
  try {
    await signIn("resend", { email, redirect: false, redirectTo: destinoSeguro(formData.get("voltar")) });
  } catch (err) {
    // Não revelamos se o e-mail existe ou se houve falha: a tela é sempre a mesma.
    console.error("Falha ao pedir link de acesso", err);
  }
  redirect("/entrar/verifique");
}
