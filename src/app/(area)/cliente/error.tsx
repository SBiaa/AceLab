"use client";

import { useEffect } from "react";
import { whatsappAceLink } from "@/lib/plano-itens";

/** Erro inesperado numa tela da área do cliente: explica, deixa tentar de novo e oferece o WhatsApp. */
export default function ErroCliente({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  const codigo = error instanceof Error && "digest" in error ? String((error as Error & { digest?: string }).digest ?? "") : "";
  return (
    <section className="a-card" role="alert">
      <div className="a-stack" style={{ textAlign: "center", justifyItems: "center", padding: "24px 0" }}>
        <h1>Ops, algo não carregou</h1>
        <p className="a-muted" style={{ maxWidth: 440 }}>
          Pode ser a internet ou uma instabilidade aqui do nosso lado. Tente de novo — se continuar, chama a gente no WhatsApp.
        </p>
        <div className="a-row" style={{ justifyContent: "center" }}>
          <button type="button" className="a-btn" onClick={() => retry()}>
            Tentar de novo
          </button>
          <a
            className="a-btn ghost"
            href={whatsappAceLink(`Oi, Ace! Uma tela da área do cliente não carregou.${codigo ? ` (código ${codigo})` : ""}`)}
            target="_blank"
            rel="noopener noreferrer"
          >
            Falar no WhatsApp
          </a>
        </div>
        {codigo && <p className="a-hint">Código do erro: {codigo}</p>}
      </div>
    </section>
  );
}
