import { asc, eq, inArray } from "drizzle-orm";
import { getOrm, empresas, posts } from "@/db";
import { Card, EmptyState, StatusPill } from "@/components/area/ui";
import { Msg } from "@/components/area/Msg";
import { formatDate } from "@/lib/format";
import { POST_TIPO_LABEL } from "@/lib/metricas";
import { getHistoricoDoPost } from "@/server/dal-aprovacao";
import { requireAdmin } from "@/server/session";
import { enviarParaAprovacao, marcarAgendado } from "../actions-fase3";

export default async function AprovacoesAdmin({ searchParams }: { searchParams: Promise<{ ok?: string; erro?: string }> }) {
  const actor = await requireAdmin();
  const { ok, erro } = await searchParams;
  const db = getOrm();
  const rows = await db
    .select({ p: posts, empresa: empresas.nome })
    .from(posts)
    .innerJoin(empresas, eq(empresas.id, posts.empresaId))
    .where(inArray(posts.status, ["ajuste_pedido", "aprovado", "aguardando_aprovacao"]))
    .orderBy(asc(posts.dataPrevista));
  const historicos = new Map(await Promise.all(rows.map(async ({ p }) => [p.id, await getHistoricoDoPost(db, actor, p.id)] as const)));

  const grupo = (status: string) => rows.filter(({ p }) => p.status === status);
  const blocos = [
    { status: "ajuste_pedido", titulo: "Ajustes pedidos pelo cliente", vazio: "Nenhum ajuste pendente ✦", acao: "reenviar" },
    { status: "aprovado", titulo: "Aprovados (falta agendar/publicar)", vazio: "Nada aprovado esperando ✦", acao: "agendar" },
    { status: "aguardando_aprovacao", titulo: "Aguardando o cliente", vazio: "Nenhum post na fila do cliente.", acao: null },
  ] as const;

  return (
    <>
      <h1>Aprovações</h1>
      <Msg ok={ok} erro={erro} />
      {blocos.map((b) => (
        <Card key={b.status}>
          <div className="a-stack">
            <h2>
              {b.titulo} ({grupo(b.status).length})
            </h2>
            {grupo(b.status).length === 0 ? (
              <EmptyState>{b.vazio}</EmptyState>
            ) : (
              <ul className="a-list">
                {grupo(b.status).map(({ p, empresa }) => {
                  const hist = historicos.get(p.id) ?? [];
                  return (
                    <li key={p.id} className="a-item" style={{ display: "block" }}>
                      <div className="a-row">
                        <div>
                          <strong>{p.titulo ?? POST_TIPO_LABEL[p.tipo]}</strong> <span className="a-muted">· {empresa}</span>
                          <p className="a-hint">
                            {POST_TIPO_LABEL[p.tipo]} · previsto {formatDate(p.dataPrevista)}
                          </p>
                        </div>
                        <div className="a-row" style={{ gap: 8 }}>
                          <StatusPill tone={b.status === "ajuste_pedido" ? "late" : b.status === "aprovado" ? "ok" : "wait"}>{p.status.replace(/_/g, " ")}</StatusPill>
                          {b.acao === "reenviar" && (
                            <form action={enviarParaAprovacao}>
                              <input type="hidden" name="id" value={p.id} />
                              <button className="a-btn sm" type="submit">
                                Reenviar para aprovação
                              </button>
                            </form>
                          )}
                          {b.acao === "agendar" && (
                            <form action={marcarAgendado}>
                              <input type="hidden" name="id" value={p.id} />
                              <button className="a-btn sm" type="submit">
                                Marcar como agendado
                              </button>
                            </form>
                          )}
                        </div>
                      </div>
                      {hist.length > 0 && (
                        <ul className="a-list" style={{ marginTop: 8 }}>
                          {hist.map((h) => (
                            <li key={h.id} className="a-hint">
                              {formatDate(h.criadoEm)} · {h.autor ?? "cliente"} {h.acao === "aprovou" ? "aprovou" : h.acao === "pediu_ajuste" ? "pediu ajuste" : "comentou"}
                              {h.texto ? `: “${h.texto}”` : ""}
                            </li>
                          ))}
                        </ul>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </Card>
      ))}
      <p className="a-hint">Para criar um post novo e mandar para aprovação, cadastre em Posts com o status “Aguardando aprovação”.</p>
    </>
  );
}
