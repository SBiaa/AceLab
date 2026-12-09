"use client";

import Link from "next/link";
import { startTransition, useActionState, type FormEvent } from "react";
import { entrar, type LoginState } from "./actions";

export function LoginForm({ voltar }: { voltar: string }) {
  const [state, action, pending] = useActionState<LoginState, FormData>(entrar, {});
  function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    startTransition(() => action(fd));
  }
  return (
    <form onSubmit={enviar} className="a-form">
      <input type="hidden" name="voltar" value={voltar} />
      <label className="a-field">
        Seu e-mail
        <input name="email" type="email" inputMode="email" autoComplete="username" required placeholder="voce@seunegocio.com.br" />
      </label>
      <label className="a-field">
        Senha
        <input name="senha" type="password" autoComplete="current-password" required />
      </label>
      {state.erro && (
        <p className="a-msg err" role="alert">
          {state.erro}
        </p>
      )}
      <button className="a-btn" type="submit" disabled={pending}>
        {pending ? "Entrando…" : "Entrar"}
      </button>
      <p className="a-hint">
        <Link href="/entrar/esqueci">Esqueci minha senha</Link>
      </p>
    </form>
  );
}
