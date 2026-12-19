import Link from "next/link";
import { PrintButton } from "@/components/area/PrintButton";
import { formatDate } from "@/lib/format";
import { requireFerramenta } from "@/server/session";
import { carregarPainel, hrefPainel, PERIODOS, type Busca } from "../dados";
import { nomePerfil, Resultados } from "../Resultados";

export default async function RelatorioInsightsPage({ searchParams }: { searchParams: Promise<Busca> }) {
  await requireFerramenta("insights");
  const actor = await requireFerramenta("insights_relatorio");
  const busca = await searchParams;
  const p = await carregarPainel(actor, busca);
  const atual: Busca = { perfil: p.perfil?.id, periodo: p.periodo };

  return (
    <>
      <div className="a-row no-print" style={{ justifyContent: "flex-start", gap: 8 }}>
        <PrintButton />
        <Link className="a-btn ghost sm" href={hrefPainel("/ferramentas/insights", atual, {})}>
          Voltar ao painel
        </Link>
      </div>
      <article className="a-stack" aria-label="Relatório de insights">
        <div className="a-stack" style={{ gap: 4 }}>
          <p className="a-label">Ace · Relatório de insights</p>
          <h1 className="a-cap">{PERIODOS[p.periodo]}</h1>
          <p className="a-muted">
            {nomePerfil(p)} · gerado em {formatDate(new Date())}
          </p>
        </div>
        <Resultados p={p} />
      </article>
    </>
  );
}
