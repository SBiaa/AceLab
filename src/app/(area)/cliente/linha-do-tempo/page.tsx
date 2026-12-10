import { getOrm } from "@/db";
import { Icon } from "@/components/area/icons";
import { Card, EmptyState } from "@/components/area/ui";
import { formatCompetencia, formatDate } from "@/lib/format";
import { getLinhaDoTempo } from "@/server/dal-fase4";
import { getEmpresaAtual, requireCliente } from "@/server/session";

const ICONE = { post: "post", entrega: "entrega", pedido: "check" } as const;

export default async function LinhaDoTempoPage({ searchParams }: { searchParams: Promise<{ empresa?: string }> }) {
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
  const eventos = await getLinhaDoTempo(getOrm(), actor, atual.id);
  const meses = new Map<string, typeof eventos>();
  for (const e of eventos) {
    const k = `${e.data.slice(0, 7)}-01`;
    meses.set(k, [...(meses.get(k) ?? []), e]);
  }

  return (
    <>
      <div className="a-stack">
        <h1>O que a Ace fez por você</h1>
        <p className="a-muted">Tudo o que foi publicado, entregue e resolvido, em ordem.</p>
      </div>
      {eventos.length === 0 ? (
        <Card>
          <EmptyState>Sua linha do tempo começa com a primeira entrega</EmptyState>
        </Card>
      ) : (
        [...meses].map(([mes, lista]) => (
          <section key={mes} className="a-stack" aria-label={formatCompetencia(mes)}>
            <h2 className="a-cap">{formatCompetencia(mes)}</h2>
            <Card>
              <ol className="a-list">
                {lista.map((e) => (
                  <li key={e.id} className="a-item" style={{ justifyContent: "flex-start", gap: 14 }}>
                    <span aria-hidden="true" style={{ flex: "none", width: 36, height: 36, borderRadius: "50%", background: "var(--a-plum-soft)", color: "var(--a-plum)", display: "grid", placeItems: "center" }}>
                      <Icon name={ICONE[e.origem]} size={18} />
                    </span>
                    <div>
                      <strong>{e.titulo}</strong>
                      <p className="a-hint">{formatDate(e.data)}</p>
                      {e.descricao && <p className="a-muted" style={{ whiteSpace: "pre-wrap" }}>{e.descricao}</p>}
                      {e.link && (
                        <a href={e.link} target="_blank" rel="noopener noreferrer">
                          Ver
                        </a>
                      )}
                    </div>
                  </li>
                ))}
              </ol>
            </Card>
          </section>
        ))
      )}
    </>
  );
}
