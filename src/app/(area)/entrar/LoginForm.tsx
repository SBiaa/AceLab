"use client";

import { useActionState } from "react";
import { pedirLink, type LoginState } from "./actions";

export function LoginForm({ voltar }: { voltar: string }) {
  const [state, action, pending] = useActionState<LoginState, FormData>(pedirLink, {});
  return (
    <form action={action} className="a-form">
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
