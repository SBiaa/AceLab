"use client";

import { startTransition, useActionState, type FormEvent } from "react";
import { CampoIsca, TurnstileWidget } from "@/components/area/TurnstileWidget";
import { BLOCOS, PERGUNTAS, type Bloco } from "@/lib/raio-x";
import { enviarRaioX, type RaioXState } from "./actions";

export function RaioXForm({ logado }: { logado: boolean }) {
  const [state, action, pending] = useActionState<RaioXState, FormData>(enviarRaioX, {});
  function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    startTransition(() => action(fd));
  }
  const blocos = Object.keys(BLOCOS) as Bloco[];

  return (
    <form onSubmit={enviar} className="a-form">
      <CampoIsca />

      <fieldset className="a-card a-stack" style={{ margin: 0 }}>
        <legend className="a-label" style={{ padding: "0 6px" }}>
          Seu negócio
        </legend>
        <label className="a-field">
          Nome do negócio
          <input name="nomeNegocio" required maxLength={160} />
        </label>
        <label className="a-field">
          Segmento
          <input name="segmento" maxLength={160} placeholder="Ex.: padaria, clínica, salão…" />
        </label>
        <label className="a-field">
          Instagram
          <input name="instagram" maxLength={120} placeholder="@seunegocio" />
        </label>
        <label className="a-field">
          Link do Google (se tiver)
          <input name="googleUrl" maxLength={600} placeholder="Cole o link do seu perfil no Google Maps" />
        </label>
        <label className="a-field">
          WhatsApp do negócio
          <input name="whatsapp" type="tel" maxLength={40} placeholder="(11) 90000-0000" />
        </label>
      </fieldset>

      {blocos.map((b) => (
        <fieldset key={b} className="a-card a-stack" style={{ margin: 0 }}>
          <legend className="a-label" style={{ padding: "0 6px" }}>
            {BLOCOS[b]}
          </legend>
          {PERGUNTAS.filter((p) => p.bloco === b).map((p) => (
            <div key={p.id} role="radiogroup" aria-label={p.texto} className="a-stack" style={{ gap: 6 }}>
              <span style={{ fontWeight: 600 }}>{p.texto}</span>
              <div className="a-row" style={{ justifyContent: "flex-start", gap: 20 }}>
                <label style={{ display: "flex", gap: 8, alignItems: "center", minHeight: 44 }}>
                  <input type="radio" name={`q_${p.id}`} value="sim" required style={{ width: 20, height: 20 }} /> Sim
                </label>
                <label style={{ display: "flex", gap: 8, alignItems: "center", minHeight: 44 }}>
                  <input type="radio" name={`q_${p.id}`} value="nao" required style={{ width: 20, height: 20 }} /> Não / não sei
                </label>
              </div>
            </div>
          ))}
        </fieldset>
      ))}

      {!logado && (
        <fieldset className="a-card a-stack" style={{ margin: 0 }}>
          <legend className="a-label" style={{ padding: "0 6px" }}>
            Para onde mandamos o resultado?
          </legend>
          <p className="a-hint">Você recebe um link por e-mail para criar sua senha e ver sua nota e as 3 prioridades.</p>
          <label className="a-field">
            Seu nome
            <input name="nome" required autoComplete="name" />
          </label>
          <label className="a-field">
            E-mail
            <input name="email" type="email" inputMode="email" autoComplete="email" required />
          </label>
          <label className="a-field">
            Seu WhatsApp (com DDD)
            <input name="telefone" type="tel" inputMode="tel" autoComplete="tel" required />
          </label>
          <label style={{ display: "flex", gap: 10, alignItems: "flex-start", fontSize: ".9rem" }}>
            <input type="checkbox" name="consentimento" required style={{ width: 22, height: 22, marginTop: 2 }} />
            <span>
              Li e aceito a <a href="/privacidade" target="_blank">política de privacidade</a>.
            </span>
          </label>
        </fieldset>
      )}

      {/* fora do bloco acima: o servidor exige a verificação também de quem está logado */}
      <TurnstileWidget />

      {state.erro && (
        <p className="a-msg err" role="alert">
          {state.erro}
        </p>
      )}
      <button className="a-btn accent" type="submit" disabled={pending}>
        {pending ? "Calculando…" : logado ? "Ver minha nota" : "Receber meu Raio-X"}
      </button>
    </form>
  );
}
