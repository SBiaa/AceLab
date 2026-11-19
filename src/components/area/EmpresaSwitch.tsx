import Link from "next/link";

/** Só aparece quando o usuário tem mais de uma empresa. */
export function EmpresaSwitch({
  lista,
  atualId,
  base,
}: {
  lista: { id: string; nome: string }[];
  atualId: string;
  base: string;
}) {
  if (lista.length < 2) return null;
  return (
    <div className="a-row" style={{ justifyContent: "flex-start", gap: 8 }} aria-label="Escolher empresa">
      {lista.map((e) => (
        <Link
          key={e.id}
          href={`${base}?empresa=${e.id}`}
          className={`a-btn sm${e.id === atualId ? "" : " ghost"}`}
          aria-current={e.id === atualId ? "true" : undefined}
        >
          {e.nome}
        </Link>
      ))}
    </div>
  );
}
