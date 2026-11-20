import { getOrm } from "@/db";
import { EmpresaSwitch } from "@/components/area/EmpresaSwitch";
import { Card, EmptyState } from "@/components/area/ui";
import { formatDate } from "@/lib/format";
import { ARQUIVO_CATEGORIA_LABEL } from "@/lib/pedidos";
import { agruparArquivos, listArquivos } from "@/server/dal-fase4";
import { getEmpresaAtual, requireCliente } from "@/server/session";

export default async function ArquivosPage({ searchParams }: { searchParams: Promise<{ empresa?: string }> }) {
  const actor = await requireCliente();
  const { empresa } = await searchParams;
  const { atual, lista } = await getEmpresaAtual(actor, empresa);
  if (!atual) {
    return (
      <Card>
        <EmptyState>Sua conta ainda não está ligada a nenhuma empresa.</EmptyState>
      </Card>
    );
  }
  const grupos = agruparArquivos(await listArquivos(getOrm(), actor, atual.id));

  return (
    <>
      <div className="a-stack">
        <h1>Arquivos da marca</h1>
        <p className="a-muted">Logo, manual, fontes e artes finais para você baixar quando precisar.</p>
        <EmpresaSwitch lista={lista} atualId={atual.id} base="/cliente/arquivos" />
      </div>
      {grupos.length === 0 ? (
        <Card>
          <EmptyState>Os arquivos da sua marca vão aparecer aqui assim que a gente organizar tudo ✦</EmptyState>
        </Card>
      ) : (
        grupos.map((g) => (
          <Card key={g.categoria}>
            <div className="a-stack">
              <h2>{ARQUIVO_CATEGORIA_LABEL[g.categoria]}</h2>
              <ul className="a-list">
                {g.arquivos.map((a) => (
                  <li key={a.id} className="a-item">
                    <div>
                      <strong>{a.nome}</strong>
                      <p className="a-hint">Adicionado em {formatDate(a.criadoEm)}</p>
                    </div>
                    <a className="a-btn sm" href={a.url} target="_blank" rel="noopener noreferrer" download>
                      Baixar
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </Card>
        ))
      )}
    </>
  );
}
