import { getOrm } from "@/db";
import { EmpresaSwitch } from "@/components/area/EmpresaSwitch";
import { Msg } from "@/components/area/Msg";
import { Card, EmptyState } from "@/components/area/ui";
import { formatDate } from "@/lib/format";
import { PLATAFORMA_LABEL, POST_TIPO_LABEL } from "@/lib/metricas";
import { agruparPorSemana, listPostsParaAprovar } from "@/server/dal-aprovacao";
import { getEmpresaAtual, requireCliente } from "@/server/session";
import { responderAprovacao } from "./actions";

function fimDaSemana(inicio: string) {
  const d = new Date(`${inicio}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 6);
  return d.toISOString().slice(0, 10);
}

export default async function AprovacaoPage({
  searchParams,
}: {
  searchParams: Promise<{ empresa?: string; ok?: string; erro?: string }>;
}) {
  const actor = await requireCliente();
  const { empresa, ok, erro } = await searchParams;
  const { atual, lista } = await getEmpresaAtual(actor, empresa);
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
      <div className="a-stack">
        <h1>Aprovar posts</h1>
        <p className="a-muted">Veja o que a gente preparou. Aprove ou peça ajuste — nada vai ao ar sem o seu ok.</p>
        <EmpresaSwitch lista={lista} atualId={atual.id} base="/cliente/aprovacao" />
      </div>
      <Msg ok={ok} erro={erro} />

      {semanas.length === 0 ? (
        <Card>
          <EmptyState>Nada esperando a sua aprovação agora. Quando tiver post novo, ele aparece aqui ✦</EmptyState>
        </Card>
      ) : (
        semanas.map((s) => (
          <section key={s.inicio ?? "sem-data"} className="a-stack" aria-label={s.inicio ? `Semana de ${formatDate(s.inicio)}` : "Sem data definida"}>
            <h2>{s.inicio ? `Semana de ${formatDate(s.inicio)} a ${formatDate(fimDaSemana(s.inicio))}` : "Data a combinar"}</h2>
            {s.posts.map((p) => {
              const img = p.printUrl ?? (p.midiaUrl && !/\.mp4(\?|$)/i.test(p.midiaUrl) ? p.midiaUrl : null);
              return (
                <Card key={p.id}>
                  <div className="a-grid c2" style={{ alignItems: "start" }}>
                    <div>
                      {img ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={img} alt={`Prévia do post ${p.titulo ?? ""}`} style={{ width: "100%", borderRadius: 12, border: "1px solid var(--a-plum-line)" }} />
                      ) : (
                        <p className="a-empty">Prévia indisponível por enquanto ✦</p>
                      )}
                    </div>
                    <div className="a-stack">
                      <div>
                        <strong>{p.titulo ?? POST_TIPO_LABEL[p.tipo]}</strong>
                        <p className="a-hint">
                          {POST_TIPO_LABEL[p.tipo]} no {PLATAFORMA_LABEL[p.plataforma]} · previsto para {formatDate(p.dataPrevista)}
                        </p>
                      </div>
                      {p.legenda && <p style={{ whiteSpace: "pre-wrap" }}>{p.legenda}</p>}

                      <form action={responderAprovacao}>
                        <input type="hidden" name="postId" value={p.id} />
                        <input type="hidden" name="empresa" value={atual.id} />
                        <input type="hidden" name="acao" value="aprovar" />
                        <button className="a-btn" type="submit">
                          Aprovar
                        </button>
                      </form>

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
                          <button className="a-btn ghost sm" type="submit">
                            Enviar pedido de ajuste
                          </button>
                        </form>
                      </details>
                    </div>
                  </div>
                </Card>
              );
            })}
          </section>
        ))
      )}
    </>
  );
}
