"use client";

import Link from "next/link";
import { startTransition, useActionState, type FormEvent } from "react";
import { pedirNovaSenha, type LoginState } from "../actions";

export function EsqueciForm() {
  const [state, action, pending] = useActionState<LoginState, FormData>(pedirNovaSenha, {});
  function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    startTransition(() => action(fd));
  }
  return (
    <form onSubmit={enviar} className="a-form">
      <label className="a-field">
        Seu e-mail
        <input name="email" type="email" inputMode="email" autoComplete="email" required placeholder="voce@seunegocio.com.br" />
      </label>
      {state.erro && (
        <p className="a-msg err" role="alert">
          {state.erro}
        </p>
      )}
      <button className="a-btn" type="submit" disabled={pending}>
        {pending ? "Enviando…" : "Enviar link"}
      </button>
      <p className="a-hint">
        <Link href="/entrar">Voltar para o login</Link>
      </p>
    </form>
  );
}
