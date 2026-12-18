import { getOrm } from "@/db";
import { PostPreview } from "@/components/area/PostPreview";
import { SubmitButton } from "@/components/area/SubmitButton";
import { Toast } from "@/components/area/Toast";
import { Card, EmptyState, PageHeader } from "@/components/area/ui";
import { SaiAoAprovar } from "@/components/area/SaiAoAprovar";
import { formatDate } from "@/lib/format";
import { PLATAFORMA_LABEL, POST_TIPO_LABEL } from "@/lib/metricas";
import { agruparPorSemana, listPostsParaAprovar } from "@/server/dal-aprovacao";
import { getEmpresaAtual, requireCliente } from "@/server/session";
import { aprovarVarios, desfazerAprovacao, responderAprovacao } from "./actions";

function fimDaSemana(inicio: string) {
  const d = new Date(`${inicio}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 6);
  return d.toISOString().slice(0, 10);
}

export default async function AprovacaoPage({ searchParams }: { searchParams: Promise<{ empresa?: string }> }) {
  const actor = await requireCliente();
  const { empresa } = await searchParams;
  const { atual } = await getEmpresaAtual(actor, empresa);
  if (!atual) {
    return (
      <Card>
        <EmptyState>Sua conta ainda não está ligada a nenhuma empresa.</EmptyState>
      </Card>
    );
  }
  const pendentes = await listPostsParaAprovar(getOrm(), actor, atual.id);
  const semanas = agruparPorSemana(pendentes);

  return (
    <>
      <Toast desfazer={desfazerAprovacao} />
      <PageHeader
        titulo="Aprovar posts"
        sub={
          pendentes.length > 0
            ? `${pendentes.length === 1 ? "1 post espera" : `${pendentes.length} posts esperam`} o seu ok. Nada vai ao ar sem a sua aprovação.`
            : "Veja o que a gente preparou. Nada vai ao ar sem a sua aprovação."
        }
      />

      {semanas.length === 0 ? (
        <Card>
          <EmptyState>Tudo aprovado por aqui. Quando tiver post novo, ele aparece nesta tela.</EmptyState>
        </Card>
      ) : (
        semanas.map((s) => (
          <section key={s.inicio ?? "sem-data"} className="a-stack" aria-label={s.inicio ? `Semana de ${formatDate(s.inicio)}` : "Sem data definida"}>
            <div className="a-row">
              {/* A semana agrupa; o post é o que se decide. O título da semana fica menor que o do post. */}
              <h2 style={{ fontSize: "1rem" }}>{s.inicio ? `Semana de ${formatDate(s.inicio)} a ${formatDate(fimDaSemana(s.inicio))}` : "Data a combinar"}</h2>
              {s.posts.length > 1 && (
                <form action={aprovarVarios}>
                  <input type="hidden" name="empresa" value={atual.id} />
                  {s.posts.map((p) => (
                    <input key={p.id} type="hidden" name="postId" value={p.id} />
                  ))}
                  <SubmitButton className="a-btn ghost sm" pendente="Aprovando…">
                    Aprovar os {s.posts.length} desta semana
                  </SubmitButton>
                </form>
              )}
            </div>
            {s.posts.map((p) => (
              <SaiAoAprovar key={p.id}>
              <Card>
                <div className="a-aprov">
                  <PostPreview
                    empresa={atual.nome}
                    printUrl={p.printUrl}
                    midiaUrl={p.midiaUrl}
                    legenda={p.legenda}
                    alt={`Prévia do post ${p.titulo ?? POST_TIPO_LABEL[p.tipo]}`}
                  />
                  <div className="a-stack">
                    <div>
                      <h3 style={{ fontSize: "1.25rem" }}>{p.titulo ?? POST_TIPO_LABEL[p.tipo]}</h3>
                      <p className="a-hint">
                        {POST_TIPO_LABEL[p.tipo]} no {PLATAFORMA_LABEL[p.plataforma]}
                        {p.dataPrevista ? ` · vai ao ar em ${formatDate(p.dataPrevista)}` : ""}
                      </p>
                    </div>

                    <form action={responderAprovacao}>
                      <input type="hidden" name="postId" value={p.id} />
                      <input type="hidden" name="empresa" value={atual.id} />
                      <input type="hidden" name="acao" value="aprovar" />
                      <SubmitButton pendente="Aprovando…">Aprovar este post</SubmitButton>
                    </form>
                    <p className="a-hint">Mudou de ideia? Logo depois de aprovar aparece a opção de desfazer.</p>

                    <details className="a-det">
                      <summary>Pedir ajuste</summary>
                      <form action={responderAprovacao} className="a-form" style={{ marginTop: 8 }}>
                        <input type="hidden" name="postId" value={p.id} />
                        <input type="hidden" name="empresa" value={atual.id} />
                        <input type="hidden" name="acao" value="ajuste" />
                        <label className="a-field">
                          O que você quer mudar?
                          <textarea name="texto" required maxLength={1000} placeholder="Ex.: trocar a foto, mudar o preço, ajustar o texto…" />
                        </label>
                        <SubmitButton className="a-btn ghost sm">Enviar pedido de ajuste</SubmitButton>
                      </form>
                    </details>
                  </div>
                </div>
              </Card>
              </SaiAoAprovar>
            ))}
          </section>
        ))
      )}
    </>
  );
}
