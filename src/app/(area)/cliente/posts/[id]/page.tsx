import Link from "next/link";
import { notFound } from "next/navigation";
import { getOrm } from "@/db";
import { Card } from "@/components/area/ui";
import { formatCompetencia, formatDate, formatNumero } from "@/lib/format";
import { METRICAS_POST, PLATAFORMA_LABEL, POST_TIPO_LABEL } from "@/lib/metricas";
import { AcessoNegadoError } from "@/server/dal";
import { getPost } from "@/server/dal-conteudo";
import { requireCliente } from "@/server/session";

const UUID = /^[0-9a-f-]{36}$/i;

export default async function PostDetalhe({ params }: { params: Promise<{ id: string }> }) {
  const actor = await requireCliente();
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  let post;
  try {
    post = await getPost(getOrm(), actor, id);
  } catch (e) {
    if (e instanceof AcessoNegadoError) notFound(); // não revela se o post existe
    throw e;
  }
  if (!post) notFound();
  const img = post.printUrl ?? (post.midiaUrl && !/\.mp4(\?|$)/i.test(post.midiaUrl) ? post.midiaUrl : null);
  const m = post.metrica;
  const mesPost = post.dataPublicada ? `${post.dataPublicada.slice(0, 7)}` : undefined;

  return (
    <>
      <Link href={`/cliente/posts${mesPost ? `?mes=${mesPost}` : ""}`}>← Voltar para as postagens</Link>
      <div className="a-grid c2" style={{ alignItems: "start" }}>
        <div className="a-stack">
          {img ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={img} alt={`Print da publicação ${post.titulo ?? ""}`} style={{ width: "100%", borderRadius: 16, border: "1px solid var(--a-plum-line)" }} />
          ) : (
            <Card soft>
              <p className="a-empty">Imagem desta publicação indisponível por enquanto ✦</p>
            </Card>
          )}
        </div>
        <div className="a-stack">
          <h1>{post.titulo ?? POST_TIPO_LABEL[post.tipo]}</h1>
          <p className="a-muted">
            {POST_TIPO_LABEL[post.tipo]} no {PLATAFORMA_LABEL[post.plataforma]} · publicado em {formatDate(post.dataPublicada)}
            {post.dataPublicada && <> ({formatCompetencia(post.dataPublicada.slice(0, 7) + "-01")})</>}
          </p>
          {post.legenda && (
            <Card>
              <p style={{ whiteSpace: "pre-wrap" }}>{post.legenda}</p>
            </Card>
          )}
          {post.link && (
            <a className="a-btn ghost sm" href={post.link} target="_blank" rel="noopener noreferrer">
              Ver no {PLATAFORMA_LABEL[post.plataforma]}
            </a>
          )}
        </div>
      </div>

      <Card>
        <div className="a-stack">
          <h2>Como foi esse post</h2>
          {m ? (
            <>
              <ul className="a-list">
                {METRICAS_POST.map((mt) => (
                  <li key={mt.key} className="a-item" style={{ display: "block" }}>
                    <div className="a-row">
                      <details>
                        <summary style={{ cursor: "pointer", listStyle: "none" }}>
                          {mt.label}{" "}
                          <span aria-hidden="true" className="a-pill off" style={{ padding: "0 8px" }}>
                            ?
                          </span>
                          <span className="sr-only" style={{ position: "absolute", left: -9999 }}>
                            (explicação)
                          </span>
                        </summary>
                        <p className="a-hint" style={{ marginTop: 6, maxWidth: 480 }}>
                          {mt.ajuda}
                        </p>
                      </details>
                      <strong className="a-big" style={{ fontSize: "1.3rem" }}>
                        {formatNumero(m[mt.key])}
                      </strong>
                    </div>
                  </li>
                ))}
              </ul>
              <p className="a-hint">Números atualizados em {formatDate(m.coletadoEm)}</p>
            </>
          ) : (
            <p className="a-empty">Ainda estamos coletando os números deste post. Volte em alguns dias ✦</p>
          )}
        </div>
      </Card>
    </>
  );
}
