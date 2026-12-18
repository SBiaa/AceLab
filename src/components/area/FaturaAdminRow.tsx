import { Field, FATURA_PILL, StatusPill } from "@/components/area/ui";
import { centavosParaInput, formatBRL, formatCompetencia, formatDate } from "@/lib/format";
import type { FaturaView } from "@/server/dal";
import { atualizarFatura, cancelarFatura, marcarFaturaPaga, reabrirFatura } from "@/app/(area)/admin/actions";

export function FaturaAdminRow({
  f,
  empresa,
  voltar,
}: {
  f: FaturaView & { pixCopiaCola: string | null };
  empresa?: string;
  voltar: string;
}) {
  const pill = FATURA_PILL[f.status];
  return (
    <li className="a-item" style={{ display: "block" }}>
      <div className="a-row">
        <div>
          <strong className="a-cap">{formatCompetencia(f.competencia)}</strong>
          {empresa && <span className="a-muted"> · {empresa}</span>}
          <p className="a-hint">
            {f.descricao} · {formatBRL(f.valorCentavos)} · vence {formatDate(f.vencimento)}
            {f.pagoEm ? ` · paga em ${formatDate(f.pagoEm)}` : ""}
          </p>
        </div>
        <div className="a-row" style={{ gap: 8 }}>
          <StatusPill tone={pill.tone}>{pill.label}</StatusPill>
          {(f.status === "pendente" || f.status === "atrasada") && (
            <form action={marcarFaturaPaga}>
              <input type="hidden" name="id" value={f.id} />
              <input type="hidden" name="voltar" value={voltar} />
              <button className="a-btn ghost sm" type="submit">
                Marcar como paga
              </button>
            </form>
          )}
          {f.status === "paga" && (
            <form action={reabrirFatura}>
              <input type="hidden" name="id" value={f.id} />
              <input type="hidden" name="voltar" value={voltar} />
              <button className="a-btn ghost sm" type="submit">
                Reabrir
              </button>
            </form>
          )}
        </div>
      </div>
      <details className="a-det">
        <summary>Editar fatura</summary>
        <form action={atualizarFatura} className="a-form" style={{ marginTop: 8 }}>
          <input type="hidden" name="id" value={f.id} />
          <input type="hidden" name="voltar" value={voltar} />
          <Field label="Descrição" name="descricao" defaultValue={f.descricao} required />
          <div className="a-form inline">
            <Field label="Valor (R$)" name="valor" defaultValue={centavosParaInput(f.valorCentavos)} required />
            <Field label="Vencimento" name="vencimento" type="date" defaultValue={f.vencimento} required />
          </div>
          <Field label="PIX copia e cola" name="pixCopiaCola" hint="Deixe em branco para o cliente ver o aviso de que o PIX será enviado.">
            <textarea name="pixCopiaCola" defaultValue={f.pixCopiaCola ?? ""} />
          </Field>
          <Field label="Link do comprovante" name="comprovanteUrl" defaultValue={f.comprovanteUrl} />
          <div className="a-row" style={{ justifyContent: "flex-start" }}>
            <button className="a-btn sm" type="submit">
              Salvar
            </button>
          </div>
        </form>
        {f.status !== "cancelada" && f.status !== "paga" && (
          <form action={cancelarFatura} style={{ marginTop: 8 }}>
            <input type="hidden" name="id" value={f.id} />
            <input type="hidden" name="voltar" value={voltar} />
            <button className="a-btn danger sm" type="submit">
              Cancelar fatura
            </button>
          </form>
        )}
      </details>
    </li>
  );
}
