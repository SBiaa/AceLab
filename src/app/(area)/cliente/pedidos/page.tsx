import { getOrm } from "@/db";
import { EmpresaSwitch } from "@/components/area/EmpresaSwitch";
import { Msg } from "@/components/area/Msg";
import { Card, EmptyState, StatusPill } from "@/components/area/ui";
import { formatDate } from "@/lib/format";
import { PEDIDO_STATUS_LABEL, PEDIDO_TIPO_LABEL, PRAZO_HORAS, prazoDoPedido } from "@/lib/pedidos";
import { listPedidos } from "@/server/dal-fase4";
import { getEmpresaAtual, requireCliente } from "@/server/session";
import { abrirPedido } from "./actions";

const agoraMs = () => Date.now(); // lido no servidor a cada requisição

export default async function PedidosPage({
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
  const pedidos = await listPedidos(getOrm(), actor, atual.id);
  const agora = new Date(agoraMs());

  return (
    <>
      <div className="a-stack">
        <h1>Pedidos</h1>
        <p className="a-muted">Precisa de uma arte, tem uma dúvida ou quer pedir outra coisa? Conta pra gente. Nosso compromisso: responder em até {PRAZO_HORAS} horas.</p>
        <EmpresaSwitch lista={lista} atualId={atual.id} base="/cliente/pedidos" />
      </div>
      <Msg ok={ok} erro={erro} />

      <Card soft>
        <form action={abrirPedido} className="a-form">
          <input type="hidden" name="empresa" value={atual.id} />
          <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
            <legend className="a-label" style={{ marginBottom: 8 }}>
              O que você precisa?
            </legend>
            <div className="a-row" style={{ justifyContent: "flex-start", gap: 14 }}>
              {Object.entries(PEDIDO_TIPO_LABEL).map(([v, l], i) => (
                <label key={v} style={{ display: "flex", gap: 8, alignItems: "center", minHeight: 44 }}>
                  <input type="radio" name="tipo" value={v} defaultChecked={i === 0} style={{ width: 20, height: 20 }} /> {l}
                </label>
              ))}
            </div>
          </fieldset>
          <label className="a-field">
            Em poucas palavras
            <input name="titulo" required minLength={3} maxLength={160} placeholder="Ex.: arte de promoção para sábado" />
          </label>
          <label className="a-field">
            Detalhes (opcional)
            <textarea name="descricao" maxLength={3000} placeholder="Quanto mais você contar, mais rápido a gente resolve." />
          </label>
          <button className="a-btn" type="submit">
            Enviar pedido
          </button>
        </form>
      </Card>

      <Card>
        <div className="a-stack">
          <h2>Seus pedidos</h2>
          {pedidos.length === 0 ? (
            <EmptyState>Você ainda não fez nenhum pedido ✦</EmptyState>
          ) : (
            <ul className="a-list">
              {pedidos.map((p) => {
                const prazo = prazoDoPedido(p, agora);
                return (
                  <li key={p.id} className="a-item" style={{ display: "block" }}>
                    <div className="a-row">
                      <div>
                        <strong>{p.titulo}</strong>
                        <p className="a-hint">
                          {PEDIDO_TIPO_LABEL[p.tipo]} · enviado em {formatDate(p.criadoEm)}
                        </p>
                      </div>
                      <StatusPill tone={p.status === "concluido" ? "ok" : p.status === "aberto" ? "wait" : "ok"}>{PEDIDO_STATUS_LABEL[p.status]}</StatusPill>
                    </div>
                    {p.descricao && <p className="a-muted" style={{ whiteSpace: "pre-wrap" }}>{p.descricao}</p>}
                    {!p.respondidoEm && (
                      <p className={`a-msg ${prazo.estado === "vencido" ? "err" : "ok"}`} style={{ marginTop: 8 }}>
                        {prazo.frase}
                      </p>
                    )}
                    {p.resposta && (
                      <div className="a-card soft" style={{ marginTop: 8 }}>
                        <span className="a-label">Resposta da Ace {p.respondidoEm ? `· ${formatDate(p.respondidoEm)}` : ""}</span>
                        <p style={{ whiteSpace: "pre-wrap" }}>{p.resposta}</p>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </Card>
    </>
  );
}
