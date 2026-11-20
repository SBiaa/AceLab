"use client";

import { startTransition, useActionState, type FormEvent } from "react";
import { pedirLink, type LoginState } from "./actions";

export function LoginForm({ voltar }: { voltar: string }) {
  const [state, action, pending] = useActionState<LoginState, FormData>(pedirLink, {});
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
        <input name="email" type="email" inputMode="email" autoComplete="email" required placeholder="voce@seunegocio.com.br" />
      </label>
      {state.erro && (
        <p className="a-msg err" role="alert">
          {state.erro}
        </p>
      )}
      <button className="a-btn" type="submit" disabled={pending}>
        {pending ? "Enviando…" : "Receber link de acesso"}
      </button>
    </form>
  );
}
