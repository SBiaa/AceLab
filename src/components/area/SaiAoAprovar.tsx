"use client";

import { useEffect, useState, type FormEvent, type ReactNode } from "react";

/**
 * Envolve o cartão de um post na fila de aprovação. Quando o formulário de "aprovar"
 * é enviado, o cartão esmaece na hora (classe `saindo`), então a saída da lista não é
 * um corte seco. Se a ação falhar e o cartão continuar na tela, ele volta ao normal.
 */
export function SaiAoAprovar({ children }: { children: ReactNode }) {
  const [saindo, setSaindo] = useState(false);

  useEffect(() => {
    if (!saindo) return;
    const t = setTimeout(() => setSaindo(false), 5000);
    return () => clearTimeout(t);
  }, [saindo]);

  function onSubmit(e: FormEvent<HTMLDivElement>) {
    const form = e.target as HTMLFormElement;
    const acao = form.querySelector<HTMLInputElement>('input[name="acao"]')?.value;
    if (acao === "aprovar") setSaindo(true);
  }

  return (
    <div className={`a-sai${saindo ? " saindo" : ""}`} onSubmitCapture={onSubmit}>
      {children}
    </div>
  );
}
