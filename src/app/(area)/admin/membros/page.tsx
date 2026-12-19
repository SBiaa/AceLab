import { getOrm } from "@/db";
import { SubmitButton } from "@/components/area/SubmitButton";
import { Toast } from "@/components/area/Toast";
import { Card, EmptyState, PageHeader, StatusPill } from "@/components/area/ui";
import { formatBRL, formatDate, hojeISO } from "@/lib/format";
import { listMembros } from "@/server/dal-membros";
import { requireAdmin } from "@/server/session";
import { ativarAssinatura, encerrarAssinatura } from "../actions-ferramentas";

export default async function MembrosAdmin() {
  const actor = await requireAdmin();
  const membros = await listMembros(getOrm(), actor);
  const assinantes = membros.filter((m) => m.vigente).length;

  return (
    <>
      <Toast />
      <PageHeader
        titulo="Membros"
        sub={`${membros.length} membro${membros.length === 1 ? "" : "s"} cadastrado${membros.length === 1 ? "" : "s"} · ${assinantes} assinante${assinantes === 1 ? "" : "s"}. Por enquanto a cobrança é combinada por fora; aqui você libera o acesso.`}
      />
      {membros.length === 0 ? (
        <EmptyState>Ninguém se cadastrou ainda.</EmptyState>
      ) : (
        <Card>
          <ul className="a-list">
            {membros.map((m) => (
              <li key={m.id} className="a-item" style={{ flexWrap: "wrap" }}>
                <div>
                  <strong>{m.apelido ?? m.nome ?? m.email}</strong>
                  <p className="a-hint">
                    {m.email}
                    {m.nomeNegocio ? ` · ${m.nomeNegocio}` : ""} · desde {formatDate(m.criadoEm)}
                  </p>
                  {m.vigente ? (
                    <p className="a-hint">
                      <StatusPill tone="ok">{m.vigente.status === "teste" ? "Assinante (teste)" : "Assinante"}</StatusPill> desde {formatDate(m.vigente.inicio)}
                      {m.vigente.fim ? ` até ${formatDate(m.vigente.fim)}` : ""}
                      {m.vigente.valorCentavos ? ` · ${formatBRL(m.vigente.valorCentavos)}/mês` : ""}
                    </p>
                  ) : m.ultima ? (
                    <p className="a-hint">Assinatura encerrada em {formatDate(m.ultima.fim)}</p>
                  ) : null}
                </div>
                {m.vigente ? (
                  <form action={encerrarAssinatura}>
                    <input type="hidden" name="usuarioId" value={m.id} />
                    <SubmitButton className="a-btn danger sm" pendente="Encerrando…">
                      Encerrar assinatura
                    </SubmitButton>
                  </form>
                ) : (
                  <details className="a-det" style={{ width: "100%" }}>
                    <summary>Ativar assinatura</summary>
                    <form action={ativarAssinatura} className="a-form inline">
                      <input type="hidden" name="usuarioId" value={m.id} />
                      <label className="a-field">
                        Tipo
                        <select name="status" defaultValue="ativa">
                          <option value="ativa">Paga</option>
                          <option value="teste">Teste grátis</option>
                        </select>
                      </label>
                      <label className="a-field">
                        Início
                        <input type="date" name="inicio" defaultValue={hojeISO()} required />
                      </label>
                      <label className="a-field">
                        Fim (opcional)
                        <input type="date" name="fim" />
                      </label>
                      <label className="a-field">
                        Valor por mês (opcional)
                        <input name="valor" inputMode="decimal" placeholder="29,90" />
                      </label>
                      <label className="a-field">
                        Observação
                        <input name="observacao" maxLength={300} placeholder="Ex.: pagou via PIX" />
                      </label>
                      <SubmitButton className="a-btn sm" pendente="Ativando…">
                        Ativar
                      </SubmitButton>
                    </form>
                  </details>
                )}
              </li>
            ))}
          </ul>
        </Card>
      )}
    </>
  );
}
