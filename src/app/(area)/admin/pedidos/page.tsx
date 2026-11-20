import { asc, eq } from "drizzle-orm";
import { getOrm, empresas, pedidos } from "@/db";
import { Card, EmptyState, Field, StatusPill } from "@/components/area/ui";
import { Msg } from "@/components/area/Msg";
import { formatDate } from "@/lib/format";
import { PEDIDO_STATUS_LABEL, PEDIDO_TIPO_LABEL, prazoDoPedido } from "@/lib/pedidos";
import { requireAdmin } from "@/server/session";
import { atualizarPedido } from "../actions-fase4";

const agoraMs = () => Date.now(); // lido no servidor a cada requisição

/** Fila de pedidos ordenada pelo prazo: quem vence primeiro (ou já venceu) aparece no topo. */
export default async function PedidosAdmin({ searchParams }: { searchParams: Promise<{ ok?: string; erro?: string }> }) {
  await requireAdmin();
  const { ok, erro } = await searchParams;
  const rows = await getOrm()
    .select({ p: pedidos, empresa: empresas.nome })
    .from(pedidos)
    .innerJoin(empresas, eq(empresas.id, pedidos.empresaId))
    .orderBy(asc(pedidos.criadoEm));
  const agora = new Date(agoraMs());

  const abertos = rows.filter(({ p }) => p.status !== "concluido");
  // Sem resposta primeiro (pelo prazo), depois os já respondidos em andamento.
  abertos.sort((a, b) => {
    const sa = a.p.respondidoEm ? 1 : 0;
    const sb = b.p.respondidoEm ? 1 : 0;
    return sa - sb || a.p.criadoEm.getTime() - b.p.criadoEm.getTime();
  });
  const concluidos = rows.filter(({ p }) => p.status === "concluido").reverse().slice(0, 20);

  const Item = ({ p, empresa }: { p: (typeof rows)[number]["p"]; empresa: string }) => {
    const prazo = prazoDoPedido(p, agora);
    return (
      <li className="a-item" style={{ display: "block" }}>
        <div className="a-row">
          <div>
            <strong>{p.titulo}</strong> <span className="a-muted">· {empresa}</span>
            <p className="a-hint">
              {PEDIDO_TIPO_LABEL[p.tipo]} · enviado em {formatDate(p.criadoEm)}
            </p>
          </div>
          <div className="a-row" style={{ gap: 8 }}>
            {!p.respondidoEm && <StatusPill tone={prazo.estado === "vencido" ? "late" : "wait"}>{prazo.estado === "vencido" ? "Prazo vencido" : prazo.frase.replace("Respondemos em até 24h — ", "")}</StatusPill>}
            <StatusPill tone={p.status === "concluido" ? "ok" : "off"}>{PEDIDO_STATUS_LABEL[p.status]}</StatusPill>
          </div>
        </div>
        {p.descricao && <p className="a-muted" style={{ whiteSpace: "pre-wrap" }}>{p.descricao}</p>}
        <details className="a-det">
          <summary>{p.respondidoEm ? "Atualizar" : "Responder"}</summary>
          <form action={atualizarPedido} className="a-form" style={{ marginTop: 8 }}>
            <input type="hidden" name="id" value={p.id} />
            <Field label="Resposta para o cliente" name="resposta">
              <textarea name="resposta" defaultValue={p.resposta ?? ""} rows={4} />
            </Field>
            <Field label="Status" name="status">
              <select name="status" defaultValue={p.status === "aberto" ? "respondido" : p.status}>
                <option value="aberto">Recebido (sem resposta)</option>
                <option value="respondido">Respondido</option>
                <option value="em_andamento">Em andamento</option>
                <option value="concluido">Concluído</option>
              </select>
            </Field>
            <button className="a-btn sm" type="submit">
              Salvar
            </button>
          </form>
        </details>
      </li>
    );
  };

  return (
    <>
      <h1>Pedidos</h1>
      <p className="a-muted">Ordenados pelo prazo de 24h: o que vence primeiro fica no topo.</p>
      <Msg ok={ok} erro={erro} />
      <Card>
        {abertos.length === 0 ? (
          <EmptyState>Nenhum pedido em aberto ✦</EmptyState>
        ) : (
          <ul className="a-list">
            {abertos.map(({ p, empresa }) => (
              <Item key={p.id} p={p} empresa={empresa} />
            ))}
          </ul>
        )}
      </Card>
      {concluidos.length > 0 && (
        <Card>
          <div className="a-stack">
            <h2>Concluídos recentemente</h2>
            <ul className="a-list">
              {concluidos.map(({ p, empresa }) => (
                <Item key={p.id} p={p} empresa={empresa} />
              ))}
            </ul>
          </div>
        </Card>
      )}
    </>
  );
}
