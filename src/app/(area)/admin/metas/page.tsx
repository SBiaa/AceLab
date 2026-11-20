import { and, asc, eq } from "drizzle-orm";
import { getOrm, empresas, metas } from "@/db";
import { Card } from "@/components/area/ui";
import { Msg } from "@/components/area/Msg";
import { competenciaDoParam } from "@/lib/format";
import { METAS_DEF, METAS_ORDEM } from "@/lib/metas";
import { requireAdmin } from "@/server/session";
import { salvarMetas } from "../actions-fase3";

export default async function MetasAdmin({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; erro?: string; empresa?: string; mes?: string }>;
}) {
  await requireAdmin();
  const { ok, erro, empresa, mes } = await searchParams;
  const db = getOrm();
  const lista = await db.select({ id: empresas.id, nome: empresas.nome }).from(empresas).orderBy(asc(empresas.nome));
  const empresaId = lista.find((e) => e.id === empresa)?.id ?? lista[0]?.id;
  const competencia = competenciaDoParam(mes);
  const atuais = empresaId
    ? await db.select().from(metas).where(and(eq(metas.empresaId, empresaId), eq(metas.competencia, competencia)))
    : [];
  const alvo = new Map(atuais.map((m) => [m.indicador, m.alvo]));

  return (
    <>
      <h1>Metas do mês</h1>
      <p className="a-muted">Poucas metas por empresa. O realizado vem dos Indicadores do mês (e do alcance dos posts).</p>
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
          <form action={salvarMetas} className="a-form" key={`${empresaId}-${competencia}`}>
            <input type="hidden" name="empresaId" value={empresaId} />
            <input type="hidden" name="mes" value={competencia.slice(0, 7)} />
            <div className="a-form inline">
              {METAS_ORDEM.map((i) => (
                <label key={i} className="a-field">
                  {METAS_DEF[i].label}
                  <input name={`alvo__${i}`} type="number" min={1} inputMode="numeric" defaultValue={alvo.get(i) ?? ""} placeholder="Sem meta" />
                </label>
              ))}
            </div>
            <p className="a-hint">Deixe em branco para não ter meta nesse item.</p>
            <button className="a-btn" type="submit">
              Salvar metas
            </button>
          </form>
        </Card>
      )}
    </>
  );
}
