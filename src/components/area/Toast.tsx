"use client";

import { useCallback, useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

/** Igual à duração de a-toast-out em area.css. */
const SAIDA_MS = 180;

/**
 * Aviso de sucesso/erro depois de uma ação. Lê ?ok= / ?erro= uma vez e limpa a URL,
 * para a mensagem não voltar ao recarregar nem ir junto num link compartilhado.
 * `desfazer` (opcional) mostra um botão que envia o formulário de desfazer.
 */
export function Toast({ desfazer }: { desfazer?: (fd: FormData) => Promise<void> }) {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const [msg, setMsg] = useState<{ tipo: "ok" | "erro"; texto: string; undo: string | null } | null>(null);
  const [saindo, setSaindo] = useState(false);

  // Some com animação: marca como "saindo" e só desmonta quando a animação termina.
  const fechar = useCallback(() => {
    setSaindo(true);
    setTimeout(() => {
      setMsg(null);
      setSaindo(false);
    }, SAIDA_MS);
  }, []);

  useEffect(() => {
    const ok = params.get("ok");
    const erro = params.get("erro");
    if (!ok && !erro) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- mensagem vem da URL, lida uma vez
    setMsg({ tipo: erro ? "erro" : "ok", texto: (erro ?? ok)!, undo: params.get("desfazer") });
    if (ok && params.get("festa")) {
      import("canvas-confetti").then(({ default: confetti }) =>
        confetti({ particleCount: 70, spread: 70, origin: { y: 0.85 }, colors: ["#32045b", "#b81435", "#f3ecf8"] })
      );
    }
    const limpos = new URLSearchParams(params);
    ["ok", "erro", "desfazer", "festa"].forEach((k) => limpos.delete(k));
    const q = limpos.toString();
    router.replace(`${pathname}${q ? `?${q}` : ""}`, { scroll: false });
  }, [params, pathname, router]);

  useEffect(() => {
    if (!msg) return;
    const t = setTimeout(fechar, msg.undo ? 10000 : 6000);
    return () => clearTimeout(t);
  }, [msg, fechar]);

  if (!msg) return null;
  return (
    <div className={`a-toast ${msg.tipo}${saindo ? " saindo" : ""}`} role={msg.tipo === "erro" ? "alert" : "status"}>
      <span>{msg.texto}</span>
      {msg.undo && desfazer && (
        <form action={desfazer}>
          <input type="hidden" name="postId" value={msg.undo} />
          <button type="submit" className="a-toast-btn">
            Desfazer
          </button>
        </form>
      )}
      <button type="button" className="a-toast-x" aria-label="Fechar aviso" onClick={fechar}>
        ×
      </button>
    </div>
  );
}
