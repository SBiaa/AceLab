"use client";

import { startTransition, useActionState, type FormEvent } from "react";
import { criarSenha, type LoginState } from "../actions";

export function SenhaForm({ email, token, voltar }: { email: string; token: string; voltar: string }) {
  const [state, action, pending] = useActionState<LoginState, FormData>(criarSenha, {});
  function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    startTransition(() => action(fd));
  }
  return (
    <form onSubmit={enviar} className="a-form">
      <input type="hidden" name="email" value={email} />
      <input type="hidden" name="token" value={token} />
      <input type="hidden" name="voltar" value={voltar} />
      <p className="a-hint">
        Conta: <strong>{email}</strong>
      </p>
      <label className="a-field">
        Nova senha
        <input name="senha" type="password" autoComplete="new-password" required minLength={8} />
      </label>
      <label className="a-field">
        Repita a senha
        <input name="confirmar" type="password" autoComplete="new-password" required minLength={8} />
      </label>
      {state.erro && (
        <p className="a-msg err" role="alert">
          {state.erro}
        </p>
      )}
      <button className="a-btn" type="submit" disabled={pending}>
        {pending ? "Salvando…" : "Salvar e entrar"}
      </button>
    </form>
  );
}
