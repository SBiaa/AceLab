import { getOrm } from "@/db";
import { EmpresaSwitch } from "@/components/area/EmpresaSwitch";
import { Card, EmptyState, StatusPill } from "@/components/area/ui";
import { formatBRL, formatDate, formatNumero } from "@/lib/format";
import { PLATAFORMA_LABEL } from "@/lib/metricas";
import { frasesDeResultado } from "@/lib/campanha-texto";
import { listCampanhas } from "@/server/dal-conteudo";
import { getEmpresaAtual, requireCliente } from "@/server/session";

const STATUS = {
  planejada: { tone: "wait", label: "Em preparação" },
  ativa: { tone: "ok", label: "No ar" },
  pausada: { tone: "off", label: "Pausada" },
  encerrada: { tone: "off", label: "Encerrada" },
} as const;

export default async function CampanhasPage({ searchParams }: { searchParams: Promise<{ empresa?: string }> }) {
  const actor = await requireCliente();
  const { empresa } = await searchParams;
  const { atual, lista } = await getEmpresaAtual(actor, empresa);
  if (!atual) {
    return (
      <Card>
        <EmptyState>Sua conta ainda não está ligada a nenhuma empresa.</EmptyState>
      </Card>
    );
  }
  const camps = await listCampanhas(getOrm(), actor, atual.id);

  return (
    <>
      <div className="a-stack">
        <h1>Campanhas</h1>
        <p className="a-muted">Os anúncios pagos que a Ace cuida para o seu negócio e o que cada um trouxe.</p>
        <EmpresaSwitch lista={lista} atualId={atual.id} base="/cliente/campanhas" />
      </div>
      {camps.length === 0 ? (
        <Card>
          <EmptyState>Ainda não temos campanhas no ar. Quando a primeira começar, você acompanha tudo por aqui ✦</EmptyState>
        </Card>
      ) : (
        camps.map((c) => {
          const frases = frasesDeResultado(c);
          const st = STATUS[c.status];
          return (
            <Card key={c.id}>
              <div className="a-stack">
                <div className="a-row">
                  <h2>{c.nome}</h2>
                  <StatusPill tone={st.tone}>{st.label}</StatusPill>
                </div>
                {c.objetivo && <p className="a-muted">Objetivo: {c.objetivo}</p>}
                <p className="a-hint">
                  {PLATAFORMA_LABEL[c.plataforma]} · {c.fim ? `${formatDate(c.inicio)} a ${formatDate(c.fim)}` : `desde ${formatDate(c.inicio)}`}
                </p>
                <div className="a-grid c2">
                  <div>
                    <span className="a-label">Investido até agora</span>
                    <p className="a-big">{formatBRL(c.metrica?.investidoCentavos ?? 0)}</p>
                    {c.verbaCentavos !== null && <p className="a-hint">de {formatBRL(c.verbaCentavos)} combinados</p>}
                  </div>
                  <div>
                    <span className="a-label">O que trouxe</span>
                    {frases.length > 0 ? (
                      frases.map((f) => (
                        <p key={f} style={{ fontWeight: 600 }}>
                          {f}
                        </p>
                      ))
                    ) : (
                      <p className="a-hint">Ainda sem resultados registrados.</p>
                    )}
                    {c.metrica && c.metrica.alcance > 0 && <p className="a-hint">{formatNumero(c.metrica.alcance)} pessoas viram o anúncio</p>}
                  </div>
                </div>
                {c.metrica && <p className="a-hint">Números atualizados em {formatDate(c.metrica.coletadoEm)}</p>}
              </div>
            </Card>
          );
        })
      )}
    </>
  );
}
