import Link from "next/link";
import { auth } from "@/auth";
import { getOrm } from "@/db";
import { EmpresaSwitch } from "@/components/area/EmpresaSwitch";
import { Card, EmptyState, FATURA_PILL, StatusPill } from "@/components/area/ui";
import { competenciaDe, formatBRL, formatCompetencia, formatDate, formatNumero, hojeISO } from "@/lib/format";
import { getMeuPlano, listFaturasDaEmpresa, proximaFatura } from "@/server/dal";
import { getResumoDoMes } from "@/server/dal-conteudo";
import { listPostsParaAprovar } from "@/server/dal-aprovacao";
import { getEmpresaAtual, requireCliente } from "@/server/session";

const STATUS_ASSINATURA = {
  ativa: { tone: "ok", label: "Plano ativo" },
  teste: { tone: "wait", label: "Período de teste" },
  pausada: { tone: "off", label: "Plano pausado" },
  encerrada: { tone: "off", label: "Plano encerrado" },
} as const;

export default async function ClienteInicio({ searchParams }: { searchParams: Promise<{ empresa?: string }> }) {
  const actor = await requireCliente();
  const { empresa } = await searchParams;
  const { atual, lista } = await getEmpresaAtual(actor, empresa);
  const s = await auth();
  const primeiroNome = s?.user?.name?.split(" ")[0];

  if (!atual) {
    return (
      <Card>
        <EmptyState>
          Sua conta ainda não está ligada a nenhuma empresa. Fala com a gente no WhatsApp que a gente resolve rapidinho ✦
        </EmptyState>
      </Card>
    );
  }

  const db = getOrm();
  const competencia = competenciaDe(hojeISO());
  const [plano, faturas, mes, paraAprovar] = await Promise.all([
    getMeuPlano(db, actor, atual.id, competencia),
    listFaturasDaEmpresa(db, actor, atual.id),
    getResumoDoMes(db, actor, atual.id, competencia),
    listPostsParaAprovar(db, actor, atual.id),
  ]);
  const proxima = proximaFatura(faturas);
  const st = plano ? STATUS_ASSINATURA[plano.assinatura.status] : null;

  return (
    <>
      <div className="a-stack">
        <h1>Olá{primeiroNome ? `, ${primeiroNome}` : ""} ✦</h1>
        <p className="a-muted">{atual.nome}</p>
        <EmpresaSwitch lista={lista} atualId={atual.id} base="/cliente" />
      </div>

      {paraAprovar.length > 0 && (
        <Card soft>
          <div className="a-row">
            <div>
              <h2>
                {paraAprovar.length === 1 ? "1 post esperando o seu ok" : `${paraAprovar.length} posts esperando o seu ok`}
              </h2>
              <p className="a-muted">Nada vai ao ar sem a sua aprovação.</p>
            </div>
            <Link href={`/cliente/aprovacao${lista.length > 1 ? `?empresa=${atual.id}` : ""}`} className="a-btn accent">
              Ver e aprovar
            </Link>
          </div>
        </Card>
      )}

      <div className="a-grid c2">
        <Card>
          <div className="a-stack">
            <span className="a-label">Seu plano</span>
            {plano && st ? (
              <>
                <div className="a-row">
                  <span className="a-big">{plano.plano?.nome ?? "Plano personalizado"}</span>
                  <StatusPill tone={st.tone}>{st.label}</StatusPill>
                </div>
                <p className="a-muted">{formatBRL(plano.assinatura.valorAcordadoCentavos)} por mês</p>
                <Link href="/cliente/plano" className="a-btn ghost sm">
                  Ver o que está incluso
                </Link>
              </>
            ) : (
              <EmptyState>Seu plano ainda está sendo preparado ✦</EmptyState>
            )}
          </div>
        </Card>

        <Card>
          <div className="a-stack">
            <span className="a-label">Próximo pagamento</span>
            {proxima ? (
              <>
                <div className="a-row">
                  <span className="a-big">{formatBRL(proxima.valorCentavos)}</span>
                  <StatusPill tone={FATURA_PILL[proxima.status].tone}>{FATURA_PILL[proxima.status].label}</StatusPill>
                </div>
                <p className="a-muted">Vence em {formatDate(proxima.vencimento)}</p>
                <Link href="/cliente/financeiro" className="a-btn sm">
                  Pagar com PIX
                </Link>
              </>
            ) : (
              <EmptyState>Tudo em dia por aqui. Obrigada! ✦</EmptyState>
            )}
          </div>
        </Card>
      </div>

      <Card soft>
        <div className="a-stack">
          <h2>Este mês ({formatCompetencia(competencia)})</h2>
          {mes.resumo.totalPosts === 0 ? (
            <EmptyState>Ainda não temos posts este mês — os primeiros saem em breve ✦</EmptyState>
          ) : (
            <>
              <div className="a-grid c2">
                <div>
                  <span className="a-label">Posts publicados</span>
                  <p className="a-big">{mes.resumo.totalPosts}</p>
                </div>
                <div>
                  <span className="a-label">Pessoas alcançadas</span>
                  <p className="a-big">{formatNumero(mes.resumo.totalAlcancado)}</p>
                </div>
              </div>
              <p className="a-hint">
                {mes.resumo.ultimaAtualizacao ? `Números atualizados em ${formatDate(mes.resumo.ultimaAtualizacao)}` : "Os números ainda estão sendo coletados."}
              </p>
              <Link href="/cliente/posts" className="a-btn ghost sm">
                Ver as postagens
              </Link>
            </>
          )}
        </div>
      </Card>
    </>
  );
}
