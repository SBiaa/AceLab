import Link from "next/link";
import { notFound } from "next/navigation";
import { getOrm } from "@/db";
import { Card } from "@/components/area/ui";
import { PostMedia } from "@/components/area/PostPreview";
import { formatDate, formatNumero } from "@/lib/format";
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
  const m = post.metrica;
  const mesPost = post.dataPublicada ? `${post.dataPublicada.slice(0, 7)}` : undefined;
  const nome = post.titulo ?? POST_TIPO_LABEL[post.tipo];

  return (
    <>
      <Link href={`/cliente/posts${mesPost ? `?mes=${mesPost}` : ""}`} className="a-hint" style={{ fontWeight: 600 }}>
        ← Voltar para as postagens
      </Link>
      {/* Título antes da mídia: no celular a prévia tem até 560px e empurrava o nome do post pra baixo da dobra. */}
      <div>
        <h1>{nome}</h1>
        <p className="a-muted">
          {POST_TIPO_LABEL[post.tipo]} no {PLATAFORMA_LABEL[post.plataforma]} · publicado em {formatDate(post.dataPublicada)}
        </p>
      </div>
      <div className="a-aprov">
        <div className="a-phone">
          <div className="a-phone-media">
            <PostMedia printUrl={post.printUrl} midiaUrl={post.midiaUrl} alt={`Publicação ${nome}`} />
          </div>
        </div>
        <div className="a-stack">
          {post.legenda && (
            <Card soft>
              <p style={{ whiteSpace: "pre-wrap" }}>{post.legenda}</p>
            </Card>
          )}
          {post.link && (
            <a className="a-btn ghost sm" style={{ justifySelf: "start" }} href={post.link} target="_blank" rel="noopener noreferrer">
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
              <div className="a-metricas">
                {METRICAS_POST.map((mt) => (
                  <div key={mt.key} className="a-metrica">
                    <span className="a-label">{mt.label}</span>
                    <p className="a-stat-v">{formatNumero(m[mt.key])}</p>
                    <p className="a-hint">{mt.ajuda}</p>
                  </div>
                ))}
              </div>
              <p className="a-hint">Números atualizados em {formatDate(m.coletadoEm)}</p>
            </>
          ) : (
            <p className="a-empty">Ainda estamos coletando os números deste post. Volte em alguns dias.</p>
          )}
        </div>
      </Card>
    </>
  );
}
