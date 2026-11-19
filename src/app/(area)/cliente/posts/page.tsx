import { getOrm } from "@/db";
import { EmpresaSwitch } from "@/components/area/EmpresaSwitch";
import { MesNav } from "@/components/area/MesNav";
import { PostThumb } from "@/components/area/PostThumb";
import { Card, EmptyState } from "@/components/area/ui";
import { competenciaDoParam, formatCompetencia, formatDate, formatNumero } from "@/lib/format";
import { getResumoDoMes } from "@/server/dal-conteudo";
import { getEmpresaAtual, requireCliente } from "@/server/session";

export default async function PostagensPage({ searchParams }: { searchParams: Promise<{ empresa?: string; mes?: string }> }) {
  const actor = await requireCliente();
  const { empresa, mes } = await searchParams;
  const { atual, lista } = await getEmpresaAtual(actor, empresa);
  if (!atual) {
    return (
      <Card>
        <EmptyState>Sua conta ainda não está ligada a nenhuma empresa.</EmptyState>
      </Card>
    );
  }
  const competencia = competenciaDoParam(mes);
  const { posts, resumo } = await getResumoDoMes(getOrm(), actor, atual.id, competencia);
  const extra = lista.length > 1 ? `&empresa=${atual.id}` : "";
  const m = resumo.melhorPost;

  return (
    <>
      <div className="a-stack">
        <h1>Postagens</h1>
        <EmpresaSwitch lista={lista} atualId={atual.id} base="/cliente/posts" />
        <MesNav base="/cliente/posts" competencia={competencia} extra={extra} />
      </div>

      {posts.length === 0 ? (
        <Card>
          <EmptyState>Ainda não temos posts em {formatCompetencia(competencia)} — os primeiros saem em breve ✦</EmptyState>
        </Card>
      ) : (
        <>
          <Card soft>
            <div className="a-stack">
              <h2>Resumo do mês</h2>
              <div className="a-grid c3">
                <div>
                  <span className="a-label">Pessoas alcançadas</span>
                  <p className="a-big">{formatNumero(resumo.totalAlcancado)}</p>
                  <p className="a-hint">
                    {resumo.variacaoPct === null
                      ? "Sem mês anterior para comparar"
                      : resumo.variacaoPct >= 0
                        ? `${resumo.variacaoPct}% a mais que no mês passado`
                        : `${Math.abs(resumo.variacaoPct)}% a menos que no mês passado`}
                  </p>
                </div>
                <div>
                  <span className="a-label">Posts publicados</span>
                  <p className="a-big">{resumo.totalPosts}</p>
                </div>
                <div>
                  <span className="a-label">O que mais funcionou</span>
                  {m ? (
                    <p>
                      <a href={`/cliente/posts/${m.id}${extra ? `?empresa=${atual.id}` : ""}`}>
                        {m.titulo ?? "Ver post"}
                      </a>
                      <span className="a-hint" style={{ display: "block" }}>
                        {formatNumero(m.metrica?.alcance ?? 0)} pessoas alcançadas
                      </span>
                    </p>
                  ) : (
                    <p className="a-hint">Assim que tivermos os números, mostramos aqui.</p>
                  )}
                </div>
              </div>
              <p className="a-hint">
                {resumo.ultimaAtualizacao
                  ? `Números atualizados em ${formatDate(resumo.ultimaAtualizacao)}`
                  : "Os números dos posts ainda estão sendo coletados."}
              </p>
            </div>
          </Card>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 6 }}>
            {posts.map((p) => (
              <PostThumb key={p.id} post={p} href={`/cliente/posts/${p.id}`} />
            ))}
          </div>
        </>
      )}
    </>
  );
}
