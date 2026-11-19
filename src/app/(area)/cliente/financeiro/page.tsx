import { getOrm } from "@/db";
import { CopyPixButton } from "@/components/area/CopyPixButton";
import { EmpresaSwitch } from "@/components/area/EmpresaSwitch";
import { Card, EmptyState, FATURA_PILL, StatusPill } from "@/components/area/ui";
import { formatBRL, formatCompetencia, formatDate } from "@/lib/format";
import { getContratoUrl, listFaturasDaEmpresa } from "@/server/dal";
import { getEmpresaAtual, requireCliente } from "@/server/session";

export default async function FinanceiroPage({ searchParams }: { searchParams: Promise<{ empresa?: string }> }) {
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

  const db = getOrm();
  const [faturas, contrato] = await Promise.all([
    listFaturasDaEmpresa(db, actor, atual.id),
    getContratoUrl(db, actor, atual.id),
  ]);

  return (
    <>
      <div className="a-stack">
        <h1>Financeiro</h1>
        <EmpresaSwitch lista={lista} atualId={atual.id} base="/cliente/financeiro" />
      </div>

      <Card>
        <div className="a-stack">
          <h2>Suas faturas</h2>
          {faturas.length === 0 ? (
            <EmptyState>Ainda não há faturas por aqui. Quando a primeira sair, ela aparece nesta tela ✦</EmptyState>
          ) : (
            <ul className="a-list">
              {faturas.map((f) => {
                const pill = FATURA_PILL[f.status];
                const emAberto = f.status === "pendente" || f.status === "atrasada";
                return (
                  <li key={f.id} className="a-item" style={{ display: "block" }}>
                    <div className="a-row">
                      <strong className="a-cap">{formatCompetencia(f.competencia)}</strong>
                      <StatusPill tone={pill.tone}>{pill.label}</StatusPill>
                    </div>
                    <p className="a-muted">
                      {f.descricao} · {formatBRL(f.valorCentavos)}
                    </p>
                    <p className="a-hint">
                      {f.status === "paga" ? `Paga em ${formatDate(f.pagoEm)}` : `Vence em ${formatDate(f.vencimento)}`}
                    </p>
                    {emAberto && f.pixCopiaCola && (
                      <div style={{ marginTop: 10 }}>
                        <CopyPixButton code={f.pixCopiaCola} />
                      </div>
                    )}
                    {emAberto && !f.pixCopiaCola && (
                      <p className="a-hint" style={{ marginTop: 10 }}>
                        O PIX desta fatura ainda não foi gerado. Chama a gente no WhatsApp que enviamos.
                      </p>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </Card>

      <Card soft>
        <div className="a-row">
          <div>
            <h2>Seu contrato</h2>
            <p className="a-muted">{contrato ? "Fica guardado aqui para você consultar quando quiser." : "Seu contrato ainda não foi anexado."}</p>
          </div>
          {contrato && (
            <a className="a-btn" href={contrato} target="_blank" rel="noopener noreferrer" download>
              Baixar contrato
            </a>
          )}
        </div>
      </Card>
    </>
  );
}
