import Link from "next/link";
import { getOrm } from "@/db";
import { MesNav } from "@/components/area/MesNav";
import { PostThumb } from "@/components/area/PostThumb";
import { Card, Delta, EmptyState, PageHeader, StatTile } from "@/components/area/ui";
import { competenciaDoParam, formatCompetencia, formatDate, formatNumero } from "@/lib/format";
import { POST_TIPO_LABEL } from "@/lib/metricas";
import { getResumoDoMes } from "@/server/dal-conteudo";
import { getEmpresaAtual, requireCliente } from "@/server/session";

type Tipo = keyof typeof POST_TIPO_LABEL;

export default async function PostagensPage({ searchParams }: { searchParams: Promise<{ empresa?: string; mes?: string; tipo?: string }> }) {
  const actor = await requireCliente();
  const { empresa, mes, tipo } = await searchParams;
  const { atual } = await getEmpresaAtual(actor, empresa);
  if (!atual) {
    return (
      <Card>
        <EmptyState>Sua conta ainda não está ligada a nenhuma empresa.</EmptyState>
      </Card>
    );
  }
  const competencia = competenciaDoParam(mes);
  const { posts, resumo } = await getResumoDoMes(getOrm(), actor, atual.id, competencia);
  const m = resumo.melhorPost;
  const tiposDoMes = [...new Set(posts.map((p) => p.tipo))] as Tipo[];
  const filtro = tipo && tiposDoMes.includes(tipo as Tipo) ? (tipo as Tipo) : null;
  const visiveis = filtro ? posts.filter((p) => p.tipo === filtro) : posts;
  const hrefTipo = (t: Tipo | null) => `/cliente/posts?mes=${competencia.slice(0, 7)}${t ? `&tipo=${t}` : ""}`;

  return (
    <>
      <PageHeader titulo="Postagens" sub="O que foi publicado e como cada post foi.">
        <MesNav base="/cliente/posts" competencia={competencia} />
      </PageHeader>

      {posts.length === 0 ? (
        <Card>
          <EmptyState>Ainda não temos posts em {formatCompetencia(competencia)} — os primeiros saem em breve.</EmptyState>
        </Card>
      ) : (
        <>
          <Card>
            <div className="a-stack">
              <div className="a-grid c3">
                <StatTile label="Pessoas alcançadas" value={formatNumero(resumo.totalAlcancado)}>
                  <Delta pct={resumo.variacaoPct} />
                </StatTile>
                <StatTile label="Posts publicados" value={resumo.totalPosts} />
                <div className="a-stat">
                  <span className="a-label">O que mais funcionou</span>
                  {m ? (
                    <>
                      <Link href={`/cliente/posts/${m.id}`} style={{ fontWeight: 600, fontSize: "1.05rem" }}>
                        {m.titulo ?? "Ver post"}
                      </Link>
                      <span className="a-hint">{formatNumero(m.metrica?.alcance ?? 0)} pessoas alcançadas</span>
                    </>
                  ) : (
                    <p className="a-hint">Assim que tivermos os números, mostramos aqui.</p>
                  )}
                </div>
              </div>
              <p className="a-hint">
                {resumo.ultimaAtualizacao ? `Números atualizados em ${formatDate(resumo.ultimaAtualizacao)}` : "Os números dos posts ainda estão sendo coletados."}
              </p>
            </div>
          </Card>

          {tiposDoMes.length > 1 && (
            <nav className="a-chips" aria-label="Filtrar por tipo">
              <Link className="a-chip" href={hrefTipo(null)} aria-current={filtro === null ? "true" : undefined}>
                Todos ({posts.length})
              </Link>
              {tiposDoMes.map((t) => (
                <Link key={t} className="a-chip" href={hrefTipo(t)} aria-current={filtro === t ? "true" : undefined}>
                  {POST_TIPO_LABEL[t]} ({posts.filter((p) => p.tipo === t).length})
                </Link>
              ))}
            </nav>
          )}

          <div className="a-thumbs">
            {visiveis.map((p) => (
              <PostThumb key={p.id} post={p} href={`/cliente/posts/${p.id}`} />
            ))}
          </div>
        </>
      )}
    </>
  );
}
