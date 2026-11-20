"use client";

import { startTransition, useActionState, type FormEvent } from "react";
import { CampoIsca, TurnstileWidget } from "@/components/area/TurnstileWidget";
import { cadastrar, type CadastroState } from "./actions";

export function CadastroForm() {
  const [state, action, pending] = useActionState<CadastroState, FormData>(cadastrar, {});
  function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    startTransition(() => action(fd));
  }
  return (
    <form onSubmit={enviar} className="a-form">
      <CampoIsca />
      <label className="a-field">
        Seu nome
        <input name="nome" required autoComplete="name" />
      </label>
      <label className="a-field">
        E-mail
        <input name="email" type="email" inputMode="email" autoComplete="email" required />
      </label>
      <label className="a-field">
        WhatsApp (com DDD)
        <input name="telefone" type="tel" inputMode="tel" autoComplete="tel" required placeholder="(11) 90000-0000" />
      </label>
      <label style={{ display: "flex", gap: 10, alignItems: "flex-start", fontSize: ".9rem" }}>
        <input type="checkbox" name="consentimento" required style={{ width: 22, height: 22, marginTop: 2 }} />
        <span>
          Li e aceito a <a href="/privacidade" target="_blank">política de privacidade</a>.
        </span>
      </label>
      <TurnstileWidget />
      {state.erro && (
        <p className="a-msg err" role="alert">
          {state.erro}
        </p>
      )}
      <button className="a-btn" type="submit" disabled={pending}>
        {pending ? "Enviando…" : "Criar meu acesso grátis"}
      </button>
    </form>
  );
}
