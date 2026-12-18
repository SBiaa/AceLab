import Link from "next/link";
import { auth } from "@/auth";
import { getOrm } from "@/db";
import { Icon } from "@/components/area/icons";
import { Card, Delta, EmptyState, FATURA_PILL, StatTile, StatusPill } from "@/components/area/ui";
import { competenciaDe, formatBRL, formatCompetencia, formatDate, formatNumero, hojeISO } from "@/lib/format";
import { PLATAFORMA_LABEL, POST_TIPO_LABEL } from "@/lib/metricas";
import { PEDIDO_STATUS_LABEL } from "@/lib/pedidos";
import { getMeuPlano, listFaturasDaEmpresa, proximaFatura } from "@/server/dal";
import { getResumoDoMes } from "@/server/dal-conteudo";
import { listPostsParaAprovar, listProximosPosts } from "@/server/dal-aprovacao";
import { listPedidos } from "@/server/dal-fase4";
import { getEmpresaAtual, requireCliente } from "@/server/session";

const STATUS_ASSINATURA = {
  ativa: { tone: "ok", label: "Plano ativo" },
  teste: { tone: "wait", label: "Período de teste" },
  pausada: { tone: "off", label: "Plano pausado" },
  encerrada: { tone: "off", label: "Plano encerrado" },
} as const;

const DIA_SEMANA = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];

export default async function ClienteInicio({ searchParams }: { searchParams: Promise<{ empresa?: string }> }) {
  const actor = await requireCliente();
  const { empresa } = await searchParams;
  const [{ atual }, s] = await Promise.all([getEmpresaAtual(actor, empresa), auth()]);
  const primeiroNome = s?.user?.name?.split(" ")[0];

  if (!atual) {
    return (
      <Card>
        <EmptyState>Sua conta ainda não está ligada a nenhuma empresa. Fala com a gente no WhatsApp que a gente resolve rapidinho.</EmptyState>
      </Card>
    );
  }

  const db = getOrm();
  const hoje = hojeISO();
  const competencia = competenciaDe(hoje);
  const [plano, faturas, mes, paraAprovar, proximos, pedidos] = await Promise.all([
    getMeuPlano(db, actor, atual.id, competencia),
    listFaturasDaEmpresa(db, actor, atual.id),
    getResumoDoMes(db, actor, atual.id, competencia),
    listPostsParaAprovar(db, actor, atual.id),
    listProximosPosts(db, actor, atual.id, hoje),
    listPedidos(db, actor, atual.id),
  ]);
  const proxima = proximaFatura(faturas);
  const atrasada = faturas.find((f) => f.status === "atrasada");
  const st = plano ? STATUS_ASSINATURA[plano.assinatura.status] : null;
  const pedidosAbertos = pedidos.filter((p) => p.status !== "concluido").slice(0, 3);

  return (
    <>
      <div className="a-stack" style={{ gap: 6 }}>
        <h1>Olá{primeiroNome ? `, ${primeiroNome}` : ""} ✦</h1>
        <p className="a-muted">{atual.nome}</p>
      </div>

      {atrasada && (
        <Card>
          <div className="a-row">
            <div className="a-row" style={{ justifyContent: "flex-start", flexWrap: "nowrap" }}>
              <span style={{ color: "var(--a-crimson)" }}>
                <Icon name="alerta" size={28} />
              </span>
              <div>
                <h2 style={{ color: "var(--a-crimson)" }}>Tem uma fatura atrasada</h2>
                <p className="a-muted">
                  {formatBRL(atrasada.valorCentavos)} · venceu em {formatDate(atrasada.vencimento)}
                </p>
              </div>
            </div>
            <Link href="/cliente/financeiro" className="a-btn accent">
              Pagar agora
            </Link>
          </div>
        </Card>
      )}

      {paraAprovar.length > 0 && (
        <Card soft>
          <div className="a-row">
            <div>
              <h2>{paraAprovar.length === 1 ? "1 post esperando o seu ok" : `${paraAprovar.length} posts esperando o seu ok`}</h2>
              <p className="a-muted">Nada vai ao ar sem a sua aprovação.</p>
            </div>
            <Link href="/cliente/aprovacao" className={atrasada ? "a-btn ghost" : "a-btn accent"}>
              Ver e aprovar
            </Link>
          </div>
        </Card>
      )}

      <Card>
        <div className="a-stack">
          <div className="a-row">
            <h2>Este mês</h2>
            <span className="a-hint a-cap">{formatCompetencia(competencia)}</span>
          </div>
          {mes.resumo.totalPosts === 0 ? (
            <EmptyState>Ainda não temos posts publicados este mês — os primeiros saem em breve.</EmptyState>
          ) : (
            <>
              <div className="a-grid c2">
                <StatTile label="Pessoas alcançadas" value={formatNumero(mes.resumo.totalAlcancado)}>
                  <Delta pct={mes.resumo.variacaoPct} />
                </StatTile>
                <StatTile label="Posts publicados" value={mes.resumo.totalPosts} />
              </div>
              <div className="a-row">
                <p className="a-hint">
                  {mes.resumo.ultimaAtualizacao ? `Números atualizados em ${formatDate(mes.resumo.ultimaAtualizacao)}` : "Os números ainda estão sendo coletados."}
                </p>
                <Link href="/cliente/posts" className="a-btn ghost sm">
                  Ver resultados
                </Link>
              </div>
            </>
          )}
        </div>
      </Card>

      <div className="a-grid c2">
        <Card>
          <div className="a-stack">
            <h2>Vem aí</h2>
            {proximos.length === 0 ? (
              <p className="a-muted">Os próximos posts aparecem aqui assim que forem aprovados.</p>
            ) : (
              <ul className="a-agenda">
                {proximos.map((p) => {
                  const d = new Date(`${p.dataPrevista}T12:00:00Z`);
                  return (
                    <li key={p.id}>
                      <span className="a-agenda-dia">
                        <strong>{d.getUTCDate()}</strong>
                        <span>{DIA_SEMANA[d.getUTCDay()]}</span>
                      </span>
                      <div>
                        <strong>{p.titulo ?? POST_TIPO_LABEL[p.tipo]}</strong>
                        <p className="a-hint">
                          {POST_TIPO_LABEL[p.tipo]} no {PLATAFORMA_LABEL[p.plataforma]}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </Card>

        <Card>
          <div className="a-stack">
            <div className="a-row">
              <h2>Seus pedidos</h2>
              <Link href="/cliente/pedidos" className="a-btn ghost sm">
                Novo pedido
              </Link>
            </div>
            {pedidosAbertos.length === 0 ? (
              <p className="a-muted">Precisa de uma arte ou tem uma dúvida? Faça um pedido — respondemos em até 24h.</p>
            ) : (
              <ul className="a-list">
                {pedidosAbertos.map((p) => (
                  <li key={p.id} className="a-item" style={{ padding: "8px 0" }}>
                    <Link href="/cliente/pedidos">{p.titulo}</Link>
                    <StatusPill tone={p.status === "aberto" ? "wait" : "info"}>{PEDIDO_STATUS_LABEL[p.status]}</StatusPill>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Card>
      </div>

      <div className="a-grid c2">
        <Card>
          <div className="a-stack">
            <span className="a-label">Seu plano</span>
            {plano && st ? (
              <>
                <div className="a-row">
                  <h3>{plano.plano?.nome ?? "Plano personalizado"}</h3>
                  <StatusPill tone={st.tone}>{st.label}</StatusPill>
                </div>
                <p className="a-muted">{formatBRL(plano.assinatura.valorAcordadoCentavos)} por mês</p>
                <Link href="/cliente/plano" className="a-btn ghost sm" style={{ justifySelf: "start" }}>
                  Ver o que está incluso
                </Link>
              </>
            ) : (
              <p className="a-muted">Seu plano ainda está sendo preparado.</p>
            )}
          </div>
        </Card>

        <Card>
          <div className="a-stack">
            <span className="a-label">Próximo pagamento</span>
            {proxima ? (
              <>
                <div className="a-row">
                  <h3>{formatBRL(proxima.valorCentavos)}</h3>
                  <StatusPill tone={FATURA_PILL[proxima.status].tone}>{FATURA_PILL[proxima.status].label}</StatusPill>
                </div>
                <p className="a-muted">Vence em {formatDate(proxima.vencimento)}</p>
                <Link href="/cliente/financeiro" className="a-btn ghost sm" style={{ justifySelf: "start" }}>
                  Pagar com PIX
                </Link>
              </>
            ) : (
              <p className="a-muted">Tudo em dia por aqui. Obrigada!</p>
            )}
          </div>
        </Card>
      </div>
    </>
  );
}
