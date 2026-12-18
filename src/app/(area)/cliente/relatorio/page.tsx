import { headers } from "next/headers";
import { getOrm } from "@/db";
import { MesNav } from "@/components/area/MesNav";
import { Msg } from "@/components/area/Msg";
import { PrintButton } from "@/components/area/PrintButton";
import { BarrasMensais } from "@/components/area/BarrasMensais";
import { Card, Delta, EmptyState, ProgressBar, StatTile } from "@/components/area/ui";
import { competenciaDoParam, formatBRL, formatCompetencia, formatDate, formatNumero } from "@/lib/format";
import { frasesDeResultado } from "@/lib/campanha-texto";
import { TIPO_LABEL } from "@/lib/plano-itens";
import { getRelatorio } from "@/server/dal-aprovacao";
import { getAlcancePorMes } from "@/server/dal-conteudo";
import { getEmpresaAtual, requireCliente } from "@/server/session";
import { salvarComentarioRelatorio } from "../../admin/actions-fase3";

/** Relatório do mês: gerado dos dados, pronto para imprimir/salvar em PDF e mandar o link no WhatsApp. */
export default async function RelatorioPage({
  searchParams,
}: {
  searchParams: Promise<{ empresa?: string; mes?: string; ok?: string; erro?: string }>;
}) {
  const actor = await requireCliente();
  const { empresa, mes, ok, erro } = await searchParams;
  const { atual, lista } = await getEmpresaAtual(actor, empresa);
  if (!atual) {
    return (
      <Card>
        <EmptyState>Sua conta ainda não está ligada a nenhuma empresa.</EmptyState>
      </Card>
    );
  }
  const competencia = competenciaDoParam(mes);
  const [r, serie] = await Promise.all([getRelatorio(getOrm(), actor, atual.id, competencia), getAlcancePorMes(getOrm(), actor, atual.id, competencia)]);
  const extra = lista.length > 1 ? `&empresa=${atual.id}` : "";

  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  const link = `${proto}://${host}/cliente/relatorio?mes=${competencia.slice(0, 7)}${lista.length > 1 ? `&empresa=${atual.id}` : ""}`;
  const zap = `https://wa.me/?text=${encodeURIComponent(`Oi! Segue o relatório de ${formatCompetencia(competencia)} da ${atual.nome}: ${link}`)}`;

  const countables = (r.plano?.itens ?? []).filter((i) => i.quantidade !== null && i.acompanhado);

  return (
    <>
      <div className="a-stack no-print">
        <MesNav base="/cliente/relatorio" competencia={competencia} extra={extra} />
        <div className="a-row" style={{ justifyContent: "flex-start", gap: 8 }}>
          <PrintButton />
          <a className="a-btn sm" href={zap} target="_blank" rel="noopener noreferrer">
            Mandar o link no WhatsApp
          </a>
        </div>
        <Msg ok={ok} erro={erro} />
      </div>

      <article className="a-stack" aria-label={`Relatório de ${formatCompetencia(competencia)}`}>
        <header>
          <p className="a-label">Ace · Relatório mensal</p>
          <h1 className="a-cap">{formatCompetencia(competencia)}</h1>
          <p className="a-muted">{r.empresa?.nome}</p>
        </header>

        {(r.comentario || actor.papel === "admin") && (
          <Card soft>
            <div className="a-stack">
              <h2>Um recado da Ace</h2>
              {r.comentario ? <p style={{ whiteSpace: "pre-wrap", maxWidth: "65ch", overflowWrap: "anywhere" }}>{r.comentario}</p> : <p className="a-hint no-print">Ainda sem comentário. Escreva abaixo.</p>}
              {actor.papel === "admin" && (
                <form action={salvarComentarioRelatorio} className="a-form no-print">
                  <input type="hidden" name="empresaId" value={atual.id} />
                  <input type="hidden" name="mes" value={competencia.slice(0, 7)} />
                  <label className="a-field">
                    Comentário da Bia (o cliente vê)
                    <textarea name="comentario" rows={5} defaultValue={r.comentario ?? ""} />
                  </label>
                  <button className="a-btn sm" type="submit">
                    Salvar comentário
                  </button>
                </form>
              )}
            </div>
          </Card>
        )}

        <Card>
          <div className="a-stack">
            <h2>Seu conteúdo</h2>
            {r.resumo.totalPosts === 0 ? (
              <EmptyState>Neste mês ainda não tivemos posts publicados.</EmptyState>
            ) : (
              <>
                <div className="a-grid c3">
                  <StatTile label="Posts publicados" value={r.resumo.totalPosts} />
                  <StatTile label="Pessoas alcançadas" value={formatNumero(r.resumo.totalAlcancado)}>
                    <Delta pct={r.resumo.variacaoPct} />
                  </StatTile>
                  <div className="a-stat">
                    <span className="a-label">O que mais funcionou</span>
                    <p style={{ fontWeight: 600 }}>{r.resumo.melhorPost?.titulo ?? "—"}</p>
                    {r.resumo.melhorPost && <p className="a-hint">{formatNumero(r.resumo.melhorPost.metrica?.alcance ?? 0)} pessoas alcançadas</p>}
                  </div>
                </div>
                {r.resumo.ultimaAtualizacao && <p className="a-hint">Números atualizados em {formatDate(r.resumo.ultimaAtualizacao)}</p>}
              </>
            )}
          </div>
        </Card>

        {serie.some((m) => m.alcance > 0) && (
          <Card>
            <div className="a-stack">
              <h2>Pessoas alcançadas nos últimos 6 meses</h2>
              <BarrasMensais dados={serie} titulo="Pessoas alcançadas por mês" />
            </div>
          </Card>
        )}

        {countables.length > 0 && (
          <Card>
            <div className="a-stack">
              <h2>O que foi entregue do seu plano</h2>
              {countables.map((i, idx) => (
                <div key={idx}>
                  <div className="a-row">
                    <span>{TIPO_LABEL[i.tipo]}</span>
                    <strong>
                      {i.usado} de {i.quantidade}
                    </strong>
                  </div>
                  <ProgressBar value={i.usado} max={i.quantidade ?? 0} label={`${TIPO_LABEL[i.tipo]}: ${i.usado} de ${i.quantidade}`} />
                </div>
              ))}
            </div>
          </Card>
        )}

        <Card>
          <div className="a-stack">
            <h2>Anúncios (campanhas)</h2>
            {r.campanhas.length === 0 ? (
              <EmptyState>Sem campanhas no ar neste período.</EmptyState>
            ) : (
              r.campanhas.map((c) => (
                <div key={c.id}>
                  <strong>{c.nome}</strong>
                  <p className="a-muted">Investido: {formatBRL(c.metrica?.investidoCentavos ?? 0)}</p>
                  {frasesDeResultado(c).map((f) => (
                    <p key={f} style={{ fontWeight: 600 }}>
                      {f}
                    </p>
                  ))}
                </div>
              ))
            )}
          </div>
        </Card>

        <Card>
          <div className="a-stack">
            <h2>Metas do mês</h2>
            {r.metas.length === 0 ? (
              <EmptyState>Sem metas definidas para este mês.</EmptyState>
            ) : (
              r.metas.map((m) => (
                <div key={m.indicador}>
                  <div className="a-row">
                    <span>{m.label}</span>
                    <strong>
                      {m.realizado === null ? "—" : formatNumero(m.realizado)} de {formatNumero(m.alvo)}
                    </strong>
                  </div>
                  <ProgressBar value={m.realizado ?? 0} max={m.alvo} label={`${m.label}: ${m.realizado ?? 0} de ${m.alvo}`} />
                  <p className="a-hint">{m.frase}</p>
                </div>
              ))
            )}
          </div>
        </Card>

        {r.indicadores && (
          <Card>
            <div className="a-stack">
              <h2>Seu negócio na internet</h2>
              <ul className="a-list">
                {r.indicadores.seguidores !== null && <li>Seguidores: <strong>{formatNumero(r.indicadores.seguidores)}</strong></li>}
                {r.indicadores.avaliacoesGoogle !== null && (
                  <li>
                    Avaliações no Google: <strong>{formatNumero(r.indicadores.avaliacoesGoogle)}</strong>
                    {r.indicadores.notaGoogle !== null && <> (nota {(r.indicadores.notaGoogle / 10).toFixed(1).replace(".", ",")})</>}
                  </li>
                )}
                {r.indicadores.cliquesWhatsapp !== null && <li>Cliques no WhatsApp: <strong>{formatNumero(r.indicadores.cliquesWhatsapp)}</strong></li>}
                {r.indicadores.agendamentos !== null && <li>Agendamentos: <strong>{formatNumero(r.indicadores.agendamentos)}</strong></li>}
              </ul>
            </div>
          </Card>
        )}
      </article>
    </>
  );
}
