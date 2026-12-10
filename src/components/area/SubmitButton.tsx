"use client";

import { useFormStatus } from "react-dom";

/** Botão de envio que avisa que está processando e bloqueia o clique duplo. */
export function SubmitButton({
  children,
  pendente = "Enviando…",
  className = "a-btn",
  name,
  value,
}: {
  children: React.ReactNode;
  pendente?: string;
  className?: string;
  name?: string;
  value?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button className={className} type="submit" disabled={pending} aria-busy={pending} name={name} value={value}>
      {pending && <span className="a-spin" aria-hidden="true" />}
      {pending ? pendente : children}
    </button>
  );
}
