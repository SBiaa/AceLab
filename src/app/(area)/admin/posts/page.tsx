import { asc, desc, eq } from "drizzle-orm";
import { getOrm, campanhas, empresas, posts } from "@/db";
import { Card, EmptyState, StatusPill } from "@/components/area/ui";
import { Msg } from "@/components/area/Msg";
import { PostForm } from "@/components/area/PostForm";
import { competenciaDe, formatDate, hojeISO } from "@/lib/format";
import { POST_TIPO_LABEL } from "@/lib/metricas";
import { proximoMes } from "@/server/dal";
import { requireAdmin } from "@/server/session";
import { atualizarPost, criarPost, excluirPost } from "../actions-conteudo";

export default async function PostsAdmin({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; erro?: string; empresa?: string; mes?: string }>;
}) {
  await requireAdmin();
  const { ok, erro, empresa, mes } = await searchParams;
  const db = getOrm();
  const competencia = mes && /^\d{4}-\d{2}$/.test(mes) ? `${mes}-01` : competenciaDe(hojeISO());
  const [listaEmpresas, listaCampanhas] = await Promise.all([
    db.select({ id: empresas.id, nome: empresas.nome }).from(empresas).orderBy(asc(empresas.nome)),
    db.select({ id: campanhas.id, nome: campanhas.nome, empresaId: campanhas.empresaId }).from(campanhas).orderBy(asc(campanhas.nome)),
  ]);
  const empresaId = listaEmpresas.some((e) => e.id === empresa) ? empresa : undefined;

  const rows = await db
    .select({ p: posts, empresa: empresas.nome })
    .from(posts)
    .innerJoin(empresas, eq(empresas.id, posts.empresaId))
    .where(empresaId ? eq(posts.empresaId, empresaId) : undefined)
    .orderBy(desc(posts.dataPublicada), desc(posts.dataPrevista), desc(posts.criadoEm))
    .limit(200);
  const noMes = rows.filter(({ p }) => {
    const d = p.dataPublicada ?? p.dataPrevista ?? p.criadoEm.toISOString().slice(0, 10);
    return d >= competencia && d < proximoMes(competencia);
  });
  const voltar = `/admin/posts?mes=${competencia.slice(0, 7)}${empresaId ? `&empresa=${empresaId}` : ""}`;

  return (
    <>
      <h1>Posts</h1>
      <Msg ok={ok} erro={erro} />

      <Card soft>
        <form className="a-form inline" method="get">
          <label className="a-field">
            Empresa
            <select name="empresa" defaultValue={empresaId ?? ""}>
              <option value="">Todas</option>
              {listaEmpresas.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.nome}
                </option>
              ))}
            </select>
          </label>
          <label className="a-field">
            Mês
            <input type="month" name="mes" defaultValue={competencia.slice(0, 7)} />
          </label>
          <button className="a-btn sm" type="submit">
            Filtrar
          </button>
        </form>
      </Card>

      <Card>
        {noMes.length === 0 ? (
          <EmptyState>Nenhum post neste mês. Cadastre o primeiro abaixo ✦</EmptyState>
        ) : (
          <ul className="a-list">
            {noMes.map(({ p, empresa: nomeEmpresa }) => (
              <li key={p.id} className="a-item" style={{ display: "block" }}>
                <div className="a-row">
                  <div>
                    <strong>{p.titulo ?? POST_TIPO_LABEL[p.tipo]}</strong>
                    <span className="a-muted"> · {nomeEmpresa}</span>
                    <p className="a-hint">
                      {POST_TIPO_LABEL[p.tipo]} · {p.dataPublicada ? `publicado em ${formatDate(p.dataPublicada)}` : `previsto ${formatDate(p.dataPrevista)}`}
                    </p>
                  </div>
                  <StatusPill tone={p.status === "publicado" ? "ok" : "wait"}>{p.status.replace(/_/g, " ")}</StatusPill>
                </div>
                <details className="a-det">
                  <summary>Editar</summary>
                  <div style={{ marginTop: 8 }}>
                    <PostForm action={atualizarPost} post={p} empresas={listaEmpresas} campanhas={listaCampanhas} voltar={voltar} botao="Salvar post" />
                    <form action={excluirPost} style={{ marginTop: 10 }}>
                      <input type="hidden" name="id" value={p.id} />
                      <input type="hidden" name="voltar" value={voltar} />
                      <button className="a-btn danger sm" type="submit">
                        Excluir post
                      </button>
                    </form>
                  </div>
                </details>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card soft>
        <details className="a-det" open={noMes.length === 0}>
          <summary>+ Novo post</summary>
          <div style={{ marginTop: 12 }}>
            <PostForm action={criarPost} empresas={listaEmpresas} campanhas={listaCampanhas} voltar={voltar} empresaId={empresaId} botao="Cadastrar post" />
          </div>
        </details>
      </Card>
    </>
  );
}

