import Link from "next/link";
import { formatCompetencia, somarMeses } from "@/lib/format";

/** Navegação de mês (anterior / próximo), mantendo outros parâmetros da URL. */
export function MesNav({ base, competencia, extra = "" }: { base: string; competencia: string; extra?: string }) {
  const href = (c: string) => `${base}?mes=${c.slice(0, 7)}${extra}`;
  return (
    <div className="a-row" style={{ justifyContent: "flex-start", gap: 6, flexWrap: "nowrap" }}>
      <Link className="a-btn ghost sm" href={href(somarMeses(competencia, -1))} aria-label="Mês anterior">
        ←
      </Link>
      <strong className="a-cap" style={{ minWidth: 140, textAlign: "center" }} aria-live="polite">
        {formatCompetencia(competencia)}
      </strong>
      <Link className="a-btn ghost sm" href={href(somarMeses(competencia, 1))} aria-label="Próximo mês">
        →
      </Link>
    </div>
  );
}
