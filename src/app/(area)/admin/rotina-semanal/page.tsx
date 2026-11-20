import Link from "next/link";
import { and, asc, desc, eq, gte, inArray, lt } from "drizzle-orm";
import { getOrm, campanhas, empresas, posts } from "@/db";
import { Card, EmptyState, StatusPill } from "@/components/area/ui";
import { Msg } from "@/components/area/Msg";
import { centavosParaInput, competenciaDe, formatDate, hojeISO } from "@/lib/format";
import { METRICAS_POST, POST_TIPO_LABEL } from "@/lib/metricas";
import { proximoMes } from "@/server/dal";
import { comMetricasDeCampanha, ultimasMetricasDePosts } from "@/server/dal-conteudo";
import { requireAdmin } from "@/server/session";
import { salvarMetricasCampanhas, salvarMetricasPosts } from "../actions-conteudo";

const SETE_DIAS = 7 * 24 * 60 * 60 * 1000;
// Função à parte: a leitura do relógio acontece no servidor, a cada requisição.
const agoraMs = () => Date.now();

/**
 * Rotina semanal (~15 min): todos os posts publicados do mês, de todos os clientes, com as métricas
 * editáveis em linha. Quem está sem atualização há mais de 7 dias aparece primeiro e em destaque.
 * Cada salvamento cria um NOVO registro (histórico) — nada é sobrescrito.
 */
export default async function RotinaSemanal({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; erro?: string; mes?: string }>;
}) {
  await requireAdmin();
  const { ok, erro, mes } = await searchParams;
  const competencia = mes && /^\d{4}-\d{2}$/.test(mes) ? `${mes}-01` : competenciaDe(hojeISO());
  const db = getOrm();

  const rows = await db
    .select({ p: posts, empresa: empresas.nome })
    .from(posts)
    .innerJoin(empresas, eq(empresas.id, posts.empresaId))
    .where(
      and(
        eq(posts.status, "publicado"),
        gte(posts.dataPublicada, competencia),
        lt(posts.dataPublicada, proximoMes(competencia))
      )
    )
    .orderBy(asc(empresas.nome), desc(posts.dataPublicada));
  const metricas = await ultimasMetricasDePosts(db, rows.map((r) => r.p.id));

  const agora = agoraMs();
  const linhas = rows
    .map(({ p, empresa }) => {
      const m = metricas.get(p.id) ?? null;
      const idade = m ? agora - m.coletadoEm.getTime() : Infinity;
      return { p, empresa, m, defasado: idade > SETE_DIAS };
    })
    .sort((a, b) => Number(b.defasado) - Number(a.defasado));
  const defasados = linhas.filter((l) => l.defasado).length;

  const camps = await db
    .select({ c: campanhas, empresa: empresas.nome })
    .from(campanhas)
    .innerJoin(empresas, eq(empresas.id, campanhas.empresaId))
    .where(inArray(campanhas.status, ["ativa"]))
    .orderBy(asc(empresas.nome));
  const campViews = await comMetricasDeCampanha(db, camps.map((c) => c.c));
  const nomeEmpresa = new Map(camps.map((c) => [c.c.id, c.empresa]));

  const voltar = `/admin/rotina-semanal?mes=${competencia.slice(0, 7)}`;

  return (
    <>
      <div className="a-row">
        <h1>Rotina semanal</h1>
        <form method="get" className="a-row" style={{ gap: 8 }}>
          <input type="month" name="mes" defaultValue={competencia.slice(0, 7)} aria-label="Mês" style={{ minHeight: 40, borderRadius: 10, padding: "0 10px", border: "1.5px solid #cfc4da" }} />
          <button className="a-btn ghost sm" type="submit">
            Ver mês
          </button>
        </form>
      </div>
      <Msg ok={ok} erro={erro} />
      <p className="a-muted">
        Digite só o que mudou. Se os números continuam iguais, marque “conferido” para registrar a data de hoje.{" "}
        {defasados > 0 ? <strong>{defasados} post(s) sem atualização há mais de 7 dias (em destaque).</strong> : "Tudo atualizado ✦"}
      </p>

      <form action={salvarMetricasPosts} className="a-stack">
        <input type="hidden" name="voltar" value={voltar} />
        {linhas.length === 0 ? (
          <Card>
            <EmptyState>Nenhum post publicado neste mês ainda.</EmptyState>
          </Card>
        ) : (
          linhas.map(({ p, empresa, m, defasado }) => (
            <section key={p.id} className="a-card" style={defasado ? { borderColor: "var(--a-crimson)", borderWidth: 2 } : undefined}>
              <input type="hidden" name="ids" value={p.id} />
              <div className="a-row" style={{ marginBottom: 10 }}>
                <div>
                  <strong>{empresa}</strong> · {p.titulo ?? POST_TIPO_LABEL[p.tipo]}
                  <p className="a-hint">
                    {POST_TIPO_LABEL[p.tipo]} · publicado em {formatDate(p.dataPublicada)}
                    {p.link && (
                      <>
                        {" · "}
                        <a href={p.link} target="_blank" rel="noopener noreferrer">
                          abrir post
                        </a>
                      </>
                    )}
                  </p>
                </div>
                <StatusPill tone={defasado ? "late" : "ok"}>
                  {m ? `Atualizado em ${formatDate(m.coletadoEm)}` : "Sem números ainda"}
                </StatusPill>
              </div>
              {m && (
                <p className="a-hint" style={{ marginTop: -4 }}>
                  {m.fonte === "meta"
                    ? "Números automáticos do Instagram. Se você salvar aqui, o registro passa a contar como manual."
                    : "Números digitados por você."}
                </p>
              )}
              <div className="a-grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(120px, 1fr))", gap: 10 }}>
                {METRICAS_POST.map((mt) => (
                  <label key={mt.key} className="a-field" style={{ fontSize: ".78rem" }}>
                    {mt.label}
                    <input
                      name={`m__${p.id}__${mt.key}`}
                      type="number"
                      min={0}
                      inputMode="numeric"
                      defaultValue={m ? m[mt.key] : ""}
                      placeholder="0"
                    />
                  </label>
                ))}
              </div>
              <label style={{ display: "flex", gap: 8, alignItems: "center", marginTop: 10, fontSize: ".9rem" }}>
                <input type="checkbox" name={`ok__${p.id}`} style={{ width: 20, height: 20 }} /> Conferido (números iguais)
              </label>
            </section>
          ))
        )}
        {linhas.length > 0 && (
          <div className="a-row" style={{ justifyContent: "flex-start" }}>
            <button className="a-btn" type="submit">
              Salvar todos os posts
            </button>
          </div>
        )}
      </form>

      <h2>Campanhas ativas</h2>
      <form action={salvarMetricasCampanhas} className="a-stack">
        <input type="hidden" name="voltar" value={voltar} />
        {campViews.length === 0 ? (
          <Card>
            <EmptyState>
              Nenhuma campanha ativa. <Link href="/admin/campanhas">Cadastrar campanha</Link>
            </EmptyState>
          </Card>
        ) : (
          campViews.map((c) => {
            const m = c.metrica;
            const defasado = !m || agora - m.coletadoEm.getTime() > SETE_DIAS;
            return (
              <section key={c.id} className="a-card" style={defasado ? { borderColor: "var(--a-crimson)", borderWidth: 2 } : undefined}>
                <input type="hidden" name="ids" value={c.id} />
                <div className="a-row" style={{ marginBottom: 10 }}>
                  <strong>
                    {nomeEmpresa.get(c.id)} · {c.nome}
                  </strong>
                  <StatusPill tone={defasado ? "late" : "ok"}>{m ? `Atualizado em ${formatDate(m.coletadoEm)}` : "Sem números ainda"}</StatusPill>
                </div>
                <div className="a-grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))", gap: 10 }}>
                  <label className="a-field" style={{ fontSize: ".78rem" }}>
                    Investido (R$)
                    <input name={`c__${c.id}__investido`} inputMode="decimal" defaultValue={m ? centavosParaInput(m.investidoCentavos) : ""} placeholder="0,00" />
                  </label>
                  {(
                    [
                      ["alcance", "Pessoas alcançadas", m?.alcance],
                      ["cliques", "Cliques", m?.cliques],
                      ["conversas", "Conversas no WhatsApp", m?.conversasWhatsapp],
                      ["leads", "Contatos recebidos", m?.leads],
                    ] as const
                  ).map(([k, label, v]) => (
                    <label key={k} className="a-field" style={{ fontSize: ".78rem" }}>
                      {label}
                      <input name={`c__${c.id}__${k}`} type="number" min={0} inputMode="numeric" defaultValue={v ?? ""} placeholder="0" />
                    </label>
                  ))}
                </div>
                <label style={{ display: "flex", gap: 8, alignItems: "center", marginTop: 10, fontSize: ".9rem" }}>
                  <input type="checkbox" name={`ok__${c.id}`} style={{ width: 20, height: 20 }} /> Conferido (números iguais)
                </label>
              </section>
            );
          })
        )}
        {campViews.length > 0 && (
          <div>
            <button className="a-btn" type="submit">
              Salvar campanhas
            </button>
          </div>
        )}
      </form>
    </>
  );
}
