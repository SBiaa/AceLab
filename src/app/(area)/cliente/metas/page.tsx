import { getOrm } from "@/db";
import { EmpresaSwitch } from "@/components/area/EmpresaSwitch";
import { MesNav } from "@/components/area/MesNav";
import { Card, EmptyState, ProgressBar } from "@/components/area/ui";
import { competenciaDoParam, formatNumero } from "@/lib/format";
import { getMetasDoMes } from "@/server/dal-aprovacao";
import { getEmpresaAtual, requireCliente } from "@/server/session";

export default async function MetasPage({ searchParams }: { searchParams: Promise<{ empresa?: string; mes?: string }> }) {
  const actor = await requireCliente();
  const { empresa, mes } = await searchParams;
  const { atual, lista } = await getEmpresaAtual(actor, empresa);
  if (!atual) {
    return (
      <Card>
        <EmptyState>Sua conta ainda não está ligada a nenhuma empresa.</EmptyState>
      </Card>
    );
  }
  const competencia = competenciaDoParam(mes);
  const metas = await getMetasDoMes(getOrm(), actor, atual.id, competencia);
  const extra = lista.length > 1 ? `&empresa=${atual.id}` : "";

  return (
    <>
      <div className="a-stack">
        <h1>Metas do mês</h1>
        <p className="a-muted">Onde a gente quer chegar este mês e como estamos indo.</p>
        <EmpresaSwitch lista={lista} atualId={atual.id} base="/cliente/metas" />
        <MesNav base="/cliente/metas" competencia={competencia} extra={extra} />
      </div>
      {metas.length === 0 ? (
        <Card>
          <EmptyState>As metas deste mês ainda estão sendo combinadas ✦</EmptyState>
        </Card>
      ) : (
        metas.map((m) => (
          <Card key={m.indicador}>
            <div className="a-stack">
              <div className="a-row">
                <h2>{m.label}</h2>
                <span>
                  <strong className="a-big" style={{ fontSize: "1.5rem" }}>
                    {m.realizado === null ? "—" : formatNumero(m.realizado)}
                  </strong>{" "}
                  <span className="a-muted">de {formatNumero(m.alvo)}</span>
                </span>
              </div>
              <ProgressBar value={m.realizado ?? 0} max={m.alvo} label={`${m.label}: ${m.realizado ?? 0} de ${m.alvo}`} />
              <p style={{ fontWeight: 600 }}>{m.frase}</p>
            </div>
          </Card>
        ))
      )}
    </>
  );
}
