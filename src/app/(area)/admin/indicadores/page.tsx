import { and, asc, eq } from "drizzle-orm";
import { getOrm, empresas, indicadoresMes } from "@/db";
import { Card, Field } from "@/components/area/ui";
import { Msg } from "@/components/area/Msg";
import { competenciaDe, hojeISO } from "@/lib/format";
import { requireAdmin } from "@/server/session";
import { salvarIndicadores } from "../actions-conteudo";

export default async function IndicadoresAdmin({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; erro?: string; empresa?: string; mes?: string }>;
}) {
  await requireAdmin();
  const { ok, erro, empresa, mes } = await searchParams;
  const db = getOrm();
  const lista = await db.select({ id: empresas.id, nome: empresas.nome }).from(empresas).orderBy(asc(empresas.nome));
  const empresaId = lista.find((e) => e.id === empresa)?.id ?? lista[0]?.id;
  const competencia = mes && /^\d{4}-\d{2}$/.test(mes) ? `${mes}-01` : competenciaDe(hojeISO());
  const [atual] = empresaId
    ? await db.select().from(indicadoresMes).where(and(eq(indicadoresMes.empresaId, empresaId), eq(indicadoresMes.competencia, competencia))).limit(1)
    : [];

  return (
    <>
      <h1>Indicadores do mês</h1>
      <Msg ok={ok} erro={erro} />
      <Card soft>
        <form method="get" className="a-form inline">
          <label className="a-field">
            Empresa
            <select name="empresa" defaultValue={empresaId}>
              {lista.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.nome}
                </option>
              ))}
            </select>
          </label>
          <label className="a-field">
            Mês
            <input type="month" name="mes" defaultValue={competencia.slice(0, 7)} />
          </label>
          <button className="a-btn sm" type="submit">
            Abrir
          </button>
        </form>
      </Card>

      {empresaId && (
        <Card>
          <form action={salvarIndicadores} className="a-form" key={`${empresaId}-${competencia}`}>
            <input type="hidden" name="empresaId" value={empresaId} />
            <input type="hidden" name="mes" value={competencia.slice(0, 7)} />
            <div className="a-form inline">
              <Field label="Seguidores" name="seguidores" type="number" defaultValue={atual?.seguidores} />
              <Field label="Avaliações no Google" name="avaliacoesGoogle" type="number" defaultValue={atual?.avaliacoesGoogle} />
              <Field label="Nota no Google (0 a 5)" name="nota" defaultValue={atual?.notaGoogle != null ? (atual.notaGoogle / 10).toFixed(1).replace(".", ",") : ""} />
              <Field label="Cliques no WhatsApp" name="cliquesWhatsapp" type="number" defaultValue={atual?.cliquesWhatsapp} />
              <Field label="Agendamentos" name="agendamentos" type="number" defaultValue={atual?.agendamentos} />
            </div>
            <Field label="Observação (o cliente não vê)" name="observacao">
              <textarea name="observacao" defaultValue={atual?.observacao ?? ""} />
            </Field>
            <button className="a-btn" type="submit">
              Salvar indicadores
            </button>
          </form>
        </Card>
      )}
    </>
  );
}
