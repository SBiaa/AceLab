"use client";

import { useEffect } from "react";

/**
 * Fecha o menu da conta (<details class="a-menu">) ao clicar fora dele ou apertar Esc.
 * O <details> nativo só fecha clicando no próprio resumo.
 */
export function MenuDismiss() {
  useEffect(() => {
    function fechar(alvo: EventTarget | null) {
      document.querySelectorAll<HTMLDetailsElement>("details.a-menu[open]").forEach((d) => {
        if (!(alvo instanceof Node) || !d.contains(alvo)) d.open = false;
      });
    }
    const onClick = (e: MouseEvent) => fechar(e.target);
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      const aberto = document.querySelector<HTMLDetailsElement>("details.a-menu[open]");
      if (!aberto) return;
      aberto.open = false;
      aberto.querySelector("summary")?.focus();
    };
    document.addEventListener("click", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("click", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, []);
  return null;
}
