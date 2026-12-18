"use client";

import { useState } from "react";

/** `principal`: a ação principal da tela (botão cheio, tamanho normal). Sem ela, vira botão secundário pequeno. */
export function CopyPixButton({ code, principal = false }: { code: string; principal?: boolean }) {
  const [state, setState] = useState<"idle" | "ok" | "err">("idle");

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setState("ok");
    } catch {
      // Fallback para navegadores sem permissão de área de transferência
      const ta = document.createElement("textarea");
      ta.value = code;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try {
        setState(document.execCommand("copy") ? "ok" : "err");
      } catch {
        setState("err");
      }
      ta.remove();
    }
    setTimeout(() => setState("idle"), 3000);
  }

  return (
    <span>
      <button type="button" className={principal ? "a-btn accent" : "a-btn ghost sm"} onClick={copy}>
        <span className="a-swap">
          <span data-on={state !== "ok"} aria-hidden={state === "ok"}>
            Copiar PIX
          </span>
          <span data-on={state === "ok"} aria-hidden={state !== "ok"}>
            PIX copiado ✓
          </span>
        </span>
      </button>
      <span aria-live="polite" className="a-hint" style={{ marginLeft: 8 }}>
        {state === "err" ? "Não consegui copiar. Segure o código e copie." : ""}
      </span>
    </span>
  );
}
