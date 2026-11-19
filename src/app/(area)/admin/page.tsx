import Link from "next/link";
import { and, eq, count, inArray, lt } from "drizzle-orm";
import { getOrm, assinaturas, empresas, faturas } from "@/db";
import { Card, Field } from "@/components/area/ui";
import { Msg } from "@/components/area/Msg";
import { formatBRL, hojeISO } from "@/lib/format";
import { requireAdmin } from "@/server/session";
import { gerarFaturasDoMes } from "./actions";

export default async function AdminResumo({ searchParams }: { searchParams: Promise<{ ok?: string; erro?: string }> }) {
  await requireAdmin();
  const { ok, erro } = await searchParams;
  const db = getOrm();
  const hoje = hojeISO();
  const [[emp], [subs], atrasadas] = await Promise.all([
    db.select({ n: count() }).from(empresas).where(eq(empresas.status, "ativa")),
    db.select({ n: count() }).from(assinaturas).where(inArray(assinaturas.status, ["ativa", "teste"])),
    db
      .select({ id: faturas.id, valor: faturas.valorCentavos, venc: faturas.vencimento })
      .from(faturas)
      .where(and(eq(faturas.status, "pendente"), lt(faturas.vencimento, hoje))),
  ]);
  const totalAtrasado = atrasadas.reduce((s, f) => s + f.valor, 0);

  return (
    <>
      <h1>Resumo</h1>
      <Msg ok={ok} erro={erro} />
      <div className="a-grid c3">
        <Card>
          <span className="a-label">Empresas ativas</span>
          <p className="a-big">{emp.n}</p>
        </Card>
        <Card>
          <span className="a-label">Assinaturas ativas</span>
          <p className="a-big">{subs.n}</p>
        </Card>
        <Card>
          <span className="a-label">Faturas atrasadas</span>
          <p className="a-big">{atrasadas.length}</p>
          <p className="a-muted">{formatBRL(totalAtrasado)} em aberto</p>
        </Card>
      </div>

      <Card soft>
        <form action={gerarFaturasDoMes} className="a-form inline">
          <Field label="Mês" name="mes" type="month" defaultValue={hoje.slice(0, 7)} required hint="Uma fatura por assinatura ativa. Pode clicar de novo sem duplicar." />
          <button className="a-btn" type="submit">
            Gerar faturas do mês
          </button>
        </form>
      </Card>

      <p>
        <Link href="/admin/faturas?status=atrasada">Ver faturas atrasadas →</Link>
      </p>
    </>
  );
}
