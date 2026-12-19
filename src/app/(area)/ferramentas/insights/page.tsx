import Link from "next/link";
import { getOrm } from "@/db";
import { Icon } from "@/components/area/icons";
import { Toast } from "@/components/area/Toast";
import { Card, EmptyState, PageHeader } from "@/components/area/ui";
import { formatDate, formatNumero } from "@/lib/format";
import { interacoes, REDE_LABEL } from "@/lib/insights";
import { POST_TIPO_LABEL } from "@/lib/metricas";
import { podeUsar } from "@/server/acesso";
import { requireFerramenta } from "@/server/session";
import { carregarPainel, hrefPainel, PERIODOS, type Busca } from "./dados";
import { Resultados } from "./Resultados";

const BASE = "/ferramentas/insights";

export default async function InsightsPage({ searchParams }: { searchParams: Promise<Busca> }) {
  const actor = await requireFerramenta("insights");
  const busca = await searchParams;
  const [p, relatorioLiberado] = await Promise.all([carregarPainel(actor, busca), podeUsar(getOrm(), actor, "insights_relatorio")]);
  const atual: Busca = { perfil: p.perfil?.id, periodo: p.periodo };

  if (p.perfis.length === 0) {
    return (
      <>
        <Toast />
        <PageHeader titulo="Insights das redes" sub="Registre seus posts e descubra que formato, dia e horário dão mais resultado." />
        <Card soft>
          <div className="a-stack">
            <h2>Comece em 2 passos</h2>
            <p>1. Cadastre a rede que você quer acompanhar. 2. Registre os números de cada post (estão nos insights do próprio app).</p>
            <div>
              <Link className="a-btn" href={`${BASE}/perfis`}>
                Adicionar minha primeira rede
              </Link>
            </div>
          </div>
        </Card>
      </>
    );
  }

  return (
    <>
      <Toast />
      <PageHeader titulo="Insights das redes" sub={`${PERIODOS[p.periodo]} · ${p.perfil ? `${REDE_LABEL[p.perfil.rede]} ${p.perfil.arroba}` : "todas as redes"}`}>
        <Link className="a-btn sm" href={`${BASE}/novo${p.perfil ? `?perfil=${p.perfil.id}` : ""}`}>
          <Icon name="mais" size={18} /> Registrar post
        </Link>
        <Link className="a-btn ghost sm" href={hrefPainel(`${BASE}/relatorio`, atual, {})}>
          {!relatorioLiberado && <Icon name="cadeado" size={18} />} Relatório
        </Link>
      </PageHeader>

      <div className="a-stack" style={{ gap: 8 }}>
        <nav className="a-chips" aria-label="Rede">
          <Link className="a-chip" href={hrefPainel(BASE, atual, { perfil: undefined })} aria-current={!p.perfil}>
            Todas
          </Link>
          {p.perfis.map((x) => (
            <Link key={x.id} className="a-chip" href={hrefPainel(BASE, atual, { perfil: x.id })} aria-current={p.perfil?.id === x.id}>
              {REDE_LABEL[x.rede]} {x.arroba}
            </Link>
          ))}
        </nav>
        <nav className="a-chips" aria-label="Período">
          {Object.entries(PERIODOS).map(([v, l]) => (
            <Link key={v} className="a-chip" href={hrefPainel(BASE, atual, { periodo: v })} aria-current={p.periodo === v}>
              {l}
            </Link>
          ))}
        </nav>
      </div>

      <Resultados p={p} />

      <Card>
        <div className="a-stack">
          <h2>Posts do período</h2>
          {p.posts.length === 0 ? (
            <EmptyState>Nenhum post registrado neste período.</EmptyState>
          ) : (
            <ul className="a-list">
              {p.posts.map((x) => {
                const perfil = p.perfilDe.get(x.perfilId);
                return (
                  <li key={x.id} className="a-item">
                    <div>
                      <strong>{x.tema || POST_TIPO_LABEL[x.formato]}</strong>
                      <p className="a-hint">
                        {perfil ? `${REDE_LABEL[perfil.rede]} · ` : ""}
                        {POST_TIPO_LABEL[x.formato]} · {formatDate(x.publicadoEm)} · {formatNumero(x.alcance)} pessoas · {formatNumero(interacoes(x))} interações
                      </p>
                    </div>
                    <Link className="a-btn ghost sm" href={`${BASE}/${x.id}`}>
                      Editar
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </Card>
    </>
  );
}
