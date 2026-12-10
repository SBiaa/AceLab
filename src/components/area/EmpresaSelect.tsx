"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { escolherEmpresa } from "@/app/(area)/cliente/actions-empresa";

/** Seletor de empresa no cabeçalho. Só aparece para quem tem mais de uma. */
export function EmpresaSelect({ lista, atualId }: { lista: { id: string; nome: string }[]; atualId: string | null }) {
  const pathname = usePathname();
  const params = useSearchParams();
  if (lista.length < 2) return null;
  const selecionada = lista.find((e) => e.id === params.get("empresa"))?.id ?? atualId ?? lista[0].id;
  return (
    <form action={escolherEmpresa} className="a-empresa">
      <input type="hidden" name="voltar" value={pathname} />
      <label className="sr-only" htmlFor="a-empresa-sel">
        Empresa em exibição
      </label>
      <select
        id="a-empresa-sel"
        name="empresa"
        key={selecionada}
        defaultValue={selecionada}
        onChange={(e) => e.currentTarget.form?.requestSubmit()}
      >
        {lista.map((e) => (
          <option key={e.id} value={e.id}>
            {e.nome}
          </option>
        ))}
      </select>
      <noscript>
        <button className="a-btn ondark sm" type="submit">
          Trocar
        </button>
      </noscript>
    </form>
  );
}
