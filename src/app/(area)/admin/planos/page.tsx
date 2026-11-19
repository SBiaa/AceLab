import Link from "next/link";
import { asc } from "drizzle-orm";
import { getOrm, planos } from "@/db";
import { Card, Field, StatusPill } from "@/components/area/ui";
import { Msg } from "@/components/area/Msg";
import { centavosParaInput, formatBRL } from "@/lib/format";
import { requireAdmin } from "@/server/session";
import { criarPlano } from "../actions";

export default async function PlanosPage({ searchParams }: { searchParams: Promise<{ ok?: string; erro?: string }> }) {
  await requireAdmin();
  const { ok, erro } = await searchParams;
  const lista = await getOrm().select().from(planos).orderBy(asc(planos.ordem), asc(planos.nome));
  return (
    <>
      <h1>Planos</h1>
      <Msg ok={ok} erro={erro} />
      <Card>
        <ul className="a-list">
          {lista.map((p) => (
            <li key={p.id} className="a-item">
              <div>
                <Link href={`/admin/planos/${p.id}`}>
                  <strong>{p.nome}</strong>
                </Link>
                <p className="a-hint">{formatBRL(p.precoMensalCentavos)} por mês</p>
              </div>
              <StatusPill tone={p.ativo ? "ok" : "off"}>{p.ativo ? "Ativo" : "Inativo"}</StatusPill>
            </li>
          ))}
        </ul>
      </Card>
      <Card soft>
        <details className="a-det">
          <summary>+ Novo plano</summary>
          <form action={criarPlano} className="a-form" style={{ marginTop: 12 }}>
            <Field label="Nome" name="nome" required />
            <Field label="Preço mensal (R$)" name="preco" defaultValue={centavosParaInput(0)} required />
            <Field label="Descrição" name="descricao" />
            <Field label="Ordem de exibição" name="ordem" type="number" defaultValue={lista.length + 1} />
            <label className="a-field">
              <span>
                <input type="checkbox" name="ativo" defaultChecked style={{ width: "auto", minHeight: 0, marginRight: 8 }} />
                Plano ativo (aparece no catálogo do cliente)
              </span>
            </label>
            <button className="a-btn" type="submit">
              Criar plano
            </button>
          </form>
        </details>
      </Card>
    </>
  );
}
