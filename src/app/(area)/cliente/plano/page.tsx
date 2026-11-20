import { getOrm } from "@/db";
import { EmpresaSwitch } from "@/components/area/EmpresaSwitch";
import { Card, EmptyState, ProgressBar, StatusPill } from "@/components/area/ui";
import { competenciaDe, formatBRL, formatDate, hojeISO } from "@/lib/format";
import { TIPOS_ORDEM, TIPO_LABEL, whatsappAceLink } from "@/lib/plano-itens";
import { getItensForaDoPlano, getMeuPlano } from "@/server/dal";
import { getEmpresaAtual, requireCliente } from "@/server/session";

export default async function MeuPlanoPage({ searchParams }: { searchParams: Promise<{ empresa?: string }> }) {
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
  const plano = await getMeuPlano(db, actor, atual.id, competenciaDe(hojeISO()));
  if (!plano) {
    return (
      <>
        <h1>Meu plano</h1>
        <Card>
          <EmptyState>Seu plano ainda está sendo preparado ✦</EmptyState>
        </Card>
      </>
    );
  }

  const incluidos = plano.itens.filter((i) => !i.extra);
  const extras = plano.itens.filter((i) => i.extra);
  const naoIncluidos = await getItensForaDoPlano(db, [...new Set(plano.itens.map((i) => i.tipo))]);
  const ordenar = <T extends { tipo: (typeof TIPOS_ORDEM)[number] }>(arr: T[]) =>
    [...arr].sort((a, b) => TIPOS_ORDEM.indexOf(a.tipo) - TIPOS_ORDEM.indexOf(b.tipo));
  const nomePlano = plano.plano?.nome ?? "Plano personalizado";

  const renderItem = (i: (typeof plano.itens)[number], key: string) => (
    <li key={key} className="a-item" style={{ display: "block" }}>
      <div className="a-row">
        <strong>{TIPO_LABEL[i.tipo]}</strong>
        {i.quantidade === null || !i.acompanhado ? (
          <StatusPill tone="ok">{i.quantidade !== null && i.quantidade > 1 ? `Incluso · ${i.quantidade} por mês` : "Incluso"}</StatusPill>
        ) : (
          <span>
            {i.usado} de {i.quantidade}
          </span>
        )}
      </div>
      {i.descricao && <p className="a-hint">{i.descricao}</p>}
      {i.quantidade !== null && i.acompanhado && (
        <div style={{ marginTop: 8 }}>
          <ProgressBar value={i.usado} max={i.quantidade} label={`${TIPO_LABEL[i.tipo]}: ${i.usado} de ${i.quantidade}`} />
        </div>
      )}
    </li>
  );

  return (
    <>
      <div className="a-stack">
        <h1>Meu plano</h1>
        <EmpresaSwitch lista={lista} atualId={atual.id} base="/cliente/plano" />
      </div>

      <Card>
        <div className="a-stack">
          <div className="a-row">
            <span className="a-big">{nomePlano}</span>
            <span className="a-big">{formatBRL(plano.assinatura.valorAcordadoCentavos)}<small style={{ fontSize: ".9rem" }} className="a-muted"> /mês</small></span>
          </div>
          <p className="a-muted">
            Desde {formatDate(plano.assinatura.inicio)} · vence todo dia {plano.assinatura.diaVencimento}
          </p>
          {plano.assinatura.condicaoEspecial && (
            <p className="a-msg ok">Condição especial: {plano.assinatura.condicaoEspecial}</p>
          )}
        </div>
      </Card>

      <Card>
        <div className="a-stack">
          <h2>O que está incluso</h2>
          <p className="a-hint">Os números do mês vão aparecendo aqui conforme as publicações saem.</p>
          {incluidos.length === 0 ? (
            <EmptyState>Os itens do seu plano serão listados aqui em breve ✦</EmptyState>
          ) : (
            <ul className="a-list">{ordenar(incluidos).map((i, idx) => renderItem(i, `i${idx}`))}</ul>
          )}
        </div>
      </Card>

      {extras.length > 0 && (
        <Card>
          <div className="a-stack">
            <h2>Extras contratados à parte</h2>
            <ul className="a-list">{ordenar(extras).map((i, idx) => renderItem(i, `x${idx}`))}</ul>
          </div>
        </Card>
      )}

      <Card soft>
        <div className="a-stack">
          <h2>Não está no seu plano</h2>
          <p className="a-muted">Quer incluir algum desses? Fala com a gente, é rapidinho.</p>
          {naoIncluidos.length === 0 ? (
            <EmptyState>Seu plano já tem tudo que a gente oferece ✦</EmptyState>
          ) : (
            <ul className="a-list">
              {ordenar(naoIncluidos).map((i) => (
                <li key={i.tipo} className="a-item">
                  <div>
                    <strong>{TIPO_LABEL[i.tipo]}</strong>
                    <p className="a-hint">Faz parte do plano {i.planoNome}</p>
                  </div>
                  <a
                    className="a-btn accent sm"
                    href={whatsappAceLink(
                      `Oi, Ace! Sou da ${atual.nome} (plano ${nomePlano}). Quero adicionar "${TIPO_LABEL[i.tipo]}" ao meu plano. Podem me passar os detalhes?`
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Quero adicionar
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
      </Card>
    </>
  );
}
