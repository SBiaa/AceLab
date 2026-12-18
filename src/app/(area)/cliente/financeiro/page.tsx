import QRCode from "qrcode";
import { getOrm } from "@/db";
import { CopyPixButton } from "@/components/area/CopyPixButton";
import { Card, EmptyState, FATURA_PILL, PageHeader, StatusPill } from "@/components/area/ui";
import { formatBRL, formatCompetencia, formatDate } from "@/lib/format";
import { whatsappAceLink } from "@/lib/plano-itens";
import { getContratoUrl, listFaturasDaEmpresa, proximaFatura } from "@/server/dal";
import { getEmpresaAtual, requireCliente } from "@/server/session";

export default async function FinanceiroPage({ searchParams }: { searchParams: Promise<{ empresa?: string }> }) {
  const actor = await requireCliente();
  const { empresa } = await searchParams;
  const { atual } = await getEmpresaAtual(actor, empresa);
  if (!atual) {
    return (
      <Card>
        <EmptyState>Sua conta ainda não está ligada a nenhuma empresa.</EmptyState>
      </Card>
    );
  }

  const db = getOrm();
  const [faturas, contrato] = await Promise.all([listFaturasDaEmpresa(db, actor, atual.id), getContratoUrl(db, actor, atual.id)]);
  const emAberto = faturas.filter((f) => f.status === "pendente" || f.status === "atrasada");
  const destaque = proximaFatura(faturas);
  const outrasAbertas = emAberto.filter((f) => f.id !== destaque?.id);
  const historico = faturas.filter((f) => f.status === "paga" || f.status === "cancelada");
  const qr = destaque?.pixCopiaCola ? await QRCode.toDataURL(destaque.pixCopiaCola, { margin: 1, width: 360, color: { dark: "#32045b" } }) : null;

  return (
    <>
      <PageHeader titulo="Financeiro" sub="Suas faturas, o PIX para pagar e o seu contrato." />

      {destaque ? (
        <Card>
          <div className="a-pix">
            <div className="a-stack">
              <div className="a-row" style={{ justifyContent: "flex-start" }}>
                <span className="a-label a-cap">{formatCompetencia(destaque.competencia)}</span>
                <StatusPill tone={FATURA_PILL[destaque.status].tone}>{FATURA_PILL[destaque.status].label}</StatusPill>
              </div>
              <p className="a-stat-v" style={{ fontSize: "clamp(1.75rem, 4.5vw, 2.2rem)" }}>
                {formatBRL(destaque.valorCentavos)}
              </p>
              <p className={destaque.status === "atrasada" ? "" : "a-muted"} style={destaque.status === "atrasada" ? { color: "var(--a-crimson)", fontWeight: 600 } : undefined}>
                {destaque.status === "atrasada" ? "Venceu em " : "Vence em "}
                {formatDate(destaque.vencimento)} · {destaque.descricao}
              </p>
              {destaque.pixCopiaCola ? (
                <>
                  <ol className="a-hint" style={{ margin: 0, paddingLeft: 18 }}>
                    <li>No celular: toque em “Copiar PIX” e cole no app do seu banco.</li>
                    <li>No computador: aponte a câmera do app do banco para o QR Code.</li>
                  </ol>
                  <div>
                    <CopyPixButton code={destaque.pixCopiaCola} principal />
                  </div>
                </>
              ) : (
                <p className="a-msg wait">
                  O PIX desta fatura ainda não foi gerado.{" "}
                  <a href={whatsappAceLink(`Oi, Ace! Preciso do PIX da fatura de ${formatCompetencia(destaque.competencia)} da ${atual.nome}.`)} target="_blank" rel="noopener noreferrer">
                    Pedir pelo WhatsApp
                  </a>
                </p>
              )}
            </div>
            {qr && (
              <div className="a-qr">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={qr} alt={`QR Code do PIX de ${formatBRL(destaque.valorCentavos)}`} />
              </div>
            )}
          </div>
        </Card>
      ) : (
        <Card soft>
          <EmptyState>Nenhuma fatura em aberto. Tudo em dia por aqui — obrigada!</EmptyState>
        </Card>
      )}

      {outrasAbertas.length > 0 && (
        <Card>
          <div className="a-stack">
            <h2>Outras faturas em aberto</h2>
            <ul className="a-list">
              {outrasAbertas.map((f) => (
                <li key={f.id} className="a-item" style={{ display: "block" }}>
                  <div className="a-row">
                    <strong className="a-cap">{formatCompetencia(f.competencia)}</strong>
                    <StatusPill tone={FATURA_PILL[f.status].tone}>{FATURA_PILL[f.status].label}</StatusPill>
                  </div>
                  <p className="a-muted">
                    {formatBRL(f.valorCentavos)} · vence em {formatDate(f.vencimento)}
                  </p>
                  {f.pixCopiaCola && (
                    <div style={{ marginTop: 8 }}>
                      <CopyPixButton code={f.pixCopiaCola} />
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </Card>
      )}

      {historico.length > 0 && (
        <Card>
          <details className="a-det">
            <summary>Histórico de faturas ({historico.length})</summary>
            <ul className="a-list" style={{ marginTop: 8 }}>
              {historico.map((f) => (
                <li key={f.id} className="a-item">
                  <div>
                    <strong className="a-cap">{formatCompetencia(f.competencia)}</strong>
                    <p className="a-hint">
                      {formatBRL(f.valorCentavos)} · {f.status === "paga" ? `paga em ${formatDate(f.pagoEm)}` : f.descricao}
                    </p>
                  </div>
                  <StatusPill tone={FATURA_PILL[f.status].tone}>{FATURA_PILL[f.status].label}</StatusPill>
                </li>
              ))}
            </ul>
          </details>
        </Card>
      )}

      <Card soft>
        <div className="a-row">
          <div>
            <h2>Seu contrato</h2>
            <p className="a-muted">{contrato ? "Fica guardado aqui para você consultar quando quiser." : "Seu contrato ainda não foi anexado."}</p>
          </div>
          {contrato && (
            <a className="a-btn ghost" href={contrato} target="_blank" rel="noopener noreferrer" download>
              Baixar contrato
            </a>
          )}
        </div>
      </Card>
    </>
  );
}
