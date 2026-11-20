import { asc, desc, eq } from "drizzle-orm";
import { getOrm, empresas, entregas } from "@/db";
import { Card, EmptyState, Field } from "@/components/area/ui";
import { Msg } from "@/components/area/Msg";
import { formatDate, hojeISO } from "@/lib/format";
import { requireAdmin } from "@/server/session";
import { criarEntrega, excluirEntrega } from "../actions-fase4";

export default async function EntregasAdmin({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; erro?: string; empresa?: string }>;
}) {
  await requireAdmin();
  const { ok, erro, empresa } = await searchParams;
  const db = getOrm();
  const lista = await db.select({ id: empresas.id, nome: empresas.nome }).from(empresas).orderBy(asc(empresas.nome));
  const empresaId = lista.find((e) => e.id === empresa)?.id ?? lista[0]?.id;
  const itens = empresaId ? await db.select().from(entregas).where(eq(entregas.empresaId, empresaId)).orderBy(desc(entregas.data)) : [];

  return (
    <>
      <h1>Entregas</h1>
      <p className="a-muted">
        Registre o que a Ace fez fora dos posts (ex.: “atualizamos seu Google Meu Negócio”, “entregamos 500 panfletos”). Aparece na linha do tempo do cliente, junto com os posts publicados e os pedidos concluídos.
      </p>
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
          <button className="a-btn sm" type="submit">
            Abrir
          </button>
        </form>
      </Card>
      {empresaId && (
        <>
          <Card soft>
            <form action={criarEntrega} className="a-form">
              <h2>Nova entrega</h2>
              <input type="hidden" name="empresaId" value={empresaId} />
              <div className="a-form inline">
                <Field label="Data" name="data" type="date" defaultValue={hojeISO()} required />
                <Field label="Tipo (opcional)" name="tipo" placeholder="Google, impressos, site…" />
              </div>
              <Field label="O que foi entregue" name="titulo" required placeholder="Atualizamos seu Google Meu Negócio" />
              <Field label="Detalhes (opcional)" name="descricao">
                <textarea name="descricao" />
              </Field>
              <Field label="Link (opcional)" name="link" placeholder="https://…" />
              <button className="a-btn" type="submit">
                Registrar entrega
              </button>
            </form>
          </Card>
          <Card>
            {itens.length === 0 ? (
              <EmptyState>Nenhuma entrega registrada para esta empresa.</EmptyState>
            ) : (
              <ul className="a-list">
                {itens.map((e) => (
                  <li key={e.id} className="a-item">
                    <div>
                      <strong>{e.titulo}</strong>
                      <p className="a-hint">
                        {formatDate(e.data)}
                        {e.tipo ? ` · ${e.tipo}` : ""}
                      </p>
                    </div>
                    <form action={excluirEntrega}>
                      <input type="hidden" name="id" value={e.id} />
                      <input type="hidden" name="empresaId" value={empresaId} />
                      <button className="a-btn danger sm" type="submit">
                        Remover
                      </button>
                    </form>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </>
      )}
    </>
  );
}
