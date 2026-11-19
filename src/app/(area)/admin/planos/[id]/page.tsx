import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { getOrm, planoItens, planos } from "@/db";
import { Card, EmptyState, Field } from "@/components/area/ui";
import { Msg } from "@/components/area/Msg";
import { centavosParaInput } from "@/lib/format";
import { TIPOS_ORDEM, TIPO_LABEL } from "@/lib/plano-itens";
import { requireAdmin } from "@/server/session";
import { adicionarItemPlano, atualizarPlano, removerItemPlano } from "../../actions";

const UUID = /^[0-9a-f-]{36}$/i;

export default async function PlanoDetalhe({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ok?: string; erro?: string }>;
}) {
  await requireAdmin();
  const [{ id }, { ok, erro }] = await Promise.all([params, searchParams]);
  if (!UUID.test(id)) notFound();
  const db = getOrm();
  const [p] = await db.select().from(planos).where(eq(planos.id, id)).limit(1);
  if (!p) notFound();
  const itens = await db.select().from(planoItens).where(eq(planoItens.planoId, id));
  itens.sort((a, b) => TIPOS_ORDEM.indexOf(a.tipo) - TIPOS_ORDEM.indexOf(b.tipo));

  return (
    <>
      <h1>{p.nome}</h1>
      <Msg ok={ok} erro={erro} />
      <Card>
        <form action={atualizarPlano} className="a-form">
          <input type="hidden" name="id" value={p.id} />
          <Field label="Nome" name="nome" defaultValue={p.nome} required />
          <Field label="Preço mensal (R$)" name="preco" defaultValue={centavosParaInput(p.precoMensalCentavos)} required />
          <Field label="Descrição" name="descricao" defaultValue={p.descricao} />
          <Field label="Ordem de exibição" name="ordem" type="number" defaultValue={p.ordem} />
          <label className="a-field">
            <span>
              <input type="checkbox" name="ativo" defaultChecked={p.ativo} style={{ width: "auto", minHeight: 0, marginRight: 8 }} />
              Plano ativo
            </span>
          </label>
          <button className="a-btn" type="submit">
            Salvar plano
          </button>
        </form>
      </Card>

      <Card>
        <div className="a-stack">
          <h2>Itens do plano</h2>
          {itens.length === 0 ? (
            <EmptyState>Nenhum item ainda.</EmptyState>
          ) : (
            <ul className="a-list">
              {itens.map((i) => (
                <li key={i.id} className="a-item">
                  <div>
                    <strong>{TIPO_LABEL[i.tipo]}</strong> — {i.quantidadeMes === null ? "sem limite" : `${i.quantidadeMes} por mês`}
                    {i.descricao && <p className="a-hint">{i.descricao}</p>}
                  </div>
                  <form action={removerItemPlano}>
                    <input type="hidden" name="planoId" value={p.id} />
                    <input type="hidden" name="itemId" value={i.id} />
                    <button className="a-btn danger sm" type="submit">
                      Remover
                    </button>
                  </form>
                </li>
              ))}
            </ul>
          )}
          <form action={adicionarItemPlano} className="a-form inline">
            <input type="hidden" name="planoId" value={p.id} />
            <Field label="Tipo" name="tipo">
              <select name="tipo" required defaultValue="">
                <option value="" disabled>
                  Escolha…
                </option>
                {TIPOS_ORDEM.map((t) => (
                  <option key={t} value={t}>
                    {TIPO_LABEL[t]}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Quantidade/mês" name="quantidade" type="number" hint="Vazio = sem limite" />
            <Field label="Descrição" name="descricao" />
            <button className="a-btn sm" type="submit">
              Adicionar item
            </button>
          </form>
        </div>
      </Card>
    </>
  );
}
