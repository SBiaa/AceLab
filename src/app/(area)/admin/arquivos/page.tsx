import { asc, eq } from "drizzle-orm";
import { getOrm, arquivos, empresas } from "@/db";
import { Card, EmptyState, Field } from "@/components/area/ui";
import { Msg } from "@/components/area/Msg";
import { formatDate } from "@/lib/format";
import { ARQUIVO_CATEGORIAS, ARQUIVO_CATEGORIA_LABEL } from "@/lib/pedidos";
import { requireAdmin } from "@/server/session";
import { criarArquivo, excluirArquivo } from "../actions-fase4";

export default async function ArquivosAdmin({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; erro?: string; empresa?: string }>;
}) {
  await requireAdmin();
  const { ok, erro, empresa } = await searchParams;
  const db = getOrm();
  const lista = await db.select({ id: empresas.id, nome: empresas.nome }).from(empresas).orderBy(asc(empresas.nome));
  const empresaId = lista.find((e) => e.id === empresa)?.id ?? lista[0]?.id;
  const itens = empresaId ? await db.select().from(arquivos).where(eq(arquivos.empresaId, empresaId)).orderBy(asc(arquivos.categoria), asc(arquivos.nome)) : [];

  return (
    <>
      <h1>Arquivos da marca</h1>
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
          <Card>
            {itens.length === 0 ? (
              <EmptyState>Nenhum arquivo para esta empresa ainda.</EmptyState>
            ) : (
              <ul className="a-list">
                {itens.map((a) => (
                  <li key={a.id} className="a-item">
                    <div>
                      <strong>{a.nome}</strong>
                      <p className="a-hint">
                        {ARQUIVO_CATEGORIA_LABEL[a.categoria]} · {formatDate(a.criadoEm)} ·{" "}
                        <a href={a.url} target="_blank" rel="noopener noreferrer">
                          abrir
                        </a>
                      </p>
                    </div>
                    <form action={excluirArquivo}>
                      <input type="hidden" name="id" value={a.id} />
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
          <Card soft>
            <form action={criarArquivo} className="a-form">
              <h2>Adicionar arquivo</h2>
              <input type="hidden" name="empresaId" value={empresaId} />
              <div className="a-form inline">
                <Field label="Categoria" name="categoria">
                  <select name="categoria" defaultValue="logo">
                    {ARQUIVO_CATEGORIAS.map((c) => (
                      <option key={c} value={c}>
                        {ARQUIVO_CATEGORIA_LABEL[c]}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Nome (o cliente vê)" name="nome" placeholder="Logo principal (PNG)" />
              </div>
              <div className="a-form inline">
                <Field label="Arquivo" name="arquivo" hint="PNG, JPG, SVG, PDF, ZIP, fontes — até 4 MB">
                  <input type="file" name="arquivo" />
                </Field>
                <Field label="…ou link" name="url" placeholder="https://…" hint="Para arquivos grandes (Drive, Dropbox)" />
              </div>
              <button className="a-btn" type="submit">
                Adicionar
              </button>
            </form>
          </Card>
        </>
      )}
    </>
  );
}
