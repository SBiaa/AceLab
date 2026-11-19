import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { getOrm, assinaturas, empresas, faturas } from "@/db";
import { Card, EmptyState } from "@/components/area/ui";
import { FaturaAdminRow } from "@/components/area/FaturaAdminRow";
import { Msg } from "@/components/area/Msg";
import { statusDaFatura } from "@/server/dal";
import { requireAdmin } from "@/server/session";

const FILTROS = [
  ["", "Todas"],
  ["pendente", "Aguardando"],
  ["atrasada", "Atrasadas"],
  ["paga", "Pagas"],
  ["cancelada", "Canceladas"],
] as const;

export default async function FaturasAdmin({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; erro?: string; status?: string }>;
}) {
  await requireAdmin();
  const { ok, erro, status = "" } = await searchParams;
  const rows = await getOrm()
    .select({ f: faturas, empresa: empresas.nome })
    .from(faturas)
    .innerJoin(assinaturas, eq(assinaturas.id, faturas.assinaturaId))
    .innerJoin(empresas, eq(empresas.id, assinaturas.empresaId))
    .orderBy(desc(faturas.competencia), desc(faturas.vencimento))
    .limit(300);

  const lista = rows
    .map(({ f, empresa }) => ({ ...f, status: statusDaFatura(f), empresa }))
    .filter((f) => !status || f.status === status);

  const voltar = `/admin/faturas${status ? `?status=${status}` : ""}`;

  return (
    <>
      <h1>Faturas</h1>
      <Msg ok={ok} erro={erro} />
      <nav className="a-row" style={{ justifyContent: "flex-start", gap: 8 }} aria-label="Filtro">
        {FILTROS.map(([v, label]) => (
          <Link key={v} className={`a-btn sm${status === v ? "" : " ghost"}`} href={v ? `/admin/faturas?status=${v}` : "/admin/faturas"}>
            {label}
          </Link>
        ))}
      </nav>
      <Card>
        {lista.length === 0 ? (
          <EmptyState>Nenhuma fatura aqui. Use “Gerar faturas do mês” no Resumo ✦</EmptyState>
        ) : (
          <ul className="a-list">
            {lista.map((f) => (
              <FaturaAdminRow
                key={f.id}
                empresa={f.empresa}
                voltar={voltar}
                f={{
                  id: f.id,
                  competencia: f.competencia,
                  descricao: f.descricao,
                  valorCentavos: f.valorCentavos,
                  vencimento: f.vencimento,
                  status: f.status,
                  pagoEm: f.pagoEm,
                  pixCopiaCola: f.pixCopiaCola,
                  comprovanteUrl: f.comprovanteUrl,
                }}
              />
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
