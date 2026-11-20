"use client";

import { startTransition, useActionState, type FormEvent } from "react";
import { gerarKit, type KitState } from "./actions";

export function KitForm() {
  const [state, action, pending] = useActionState<KitState, FormData>(gerarKit, {});
  function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    startTransition(() => action(fd));
  }
  return (
    <form onSubmit={enviar} className="a-form">
      <label className="a-field">
        Nome do seu negócio
        <input name="nomeNegocio" required maxLength={120} />
      </label>
      <label className="a-field">
        Link do seu perfil no Google
        <input name="googleUrl" required maxLength={600} placeholder="https://g.page/… ou https://maps.app.goo.gl/…" />
        <span className="a-hint">
          No Google Maps, abra o seu negócio → <strong>Compartilhar</strong> (ou “Pedir avaliações”) → copie o link.
        </span>
      </label>
      {state.erro && (
        <p className="a-msg err" role="alert">
          {state.erro}
        </p>
      )}
      <button className="a-btn" type="submit" disabled={pending}>
        {pending ? "Gerando…" : "Gerar meu kit"}
      </button>
    </form>
  );
}
