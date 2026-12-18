import { AreaShell } from "@/components/area/AreaShell";
import { auth } from "@/auth";
import { getOrm } from "@/db";
import { contarAvisosAdmin } from "@/server/dal-aprovacao";
import { contarPendentesComunidade } from "@/server/dal-comunidade";
import { contarPedidosSemResposta } from "@/server/dal-fase4";
import { contarLeadsNovos } from "@/server/dal-leads";
import { requireAdmin } from "@/server/session";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const actor = await requireAdmin();
  const [s, avisos, pedidosAbertos, leadsNovos, comunidadePendentes] = await Promise.all([
    auth(),
    contarAvisosAdmin(getOrm(), actor),
    contarPedidosSemResposta(getOrm(), actor),
    contarLeadsNovos(getOrm(), actor),
    contarPendentesComunidade(getOrm(), actor),
  ]);
  return (
    <AreaShell
      titulo="Painel admin"
      inicio="/admin"
      nome={s?.user?.name?.split(" ")[0] ?? s?.user?.email ?? ""}
      nav={[
        { href: "/admin", label: "Resumo" },
        { href: "/admin/aprovacoes", label: avisos.total > 0 ? `Aprovações (${avisos.total})` : "Aprovações" },
        { href: "/admin/pedidos", label: pedidosAbertos > 0 ? `Pedidos (${pedidosAbertos})` : "Pedidos" },
        { href: "/admin/leads", label: leadsNovos > 0 ? `Leads (${leadsNovos})` : "Leads" },
        { href: "/admin/membros", label: "Membros" },
        { href: "/admin/ferramentas", label: "Ferramentas" },
        { href: "/admin/comunidade", label: comunidadePendentes > 0 ? `Comunidade (${comunidadePendentes})` : "Comunidade" },
        { href: "/admin/empresas", label: "Empresas" },
        { href: "/admin/planos", label: "Planos" },
        { href: "/admin/posts", label: "Posts" },
        { href: "/admin/blog", label: "Blog" },
        { href: "/admin/rotina-semanal", label: "Rotina semanal" },
        { href: "/admin/campanhas", label: "Campanhas" },
        { href: "/admin/indicadores", label: "Indicadores" },
        { href: "/admin/conexoes", label: "Conexões" },
        { href: "/admin/metas", label: "Metas" },
        { href: "/admin/arquivos", label: "Arquivos" },
        { href: "/admin/entregas", label: "Entregas" },
        { href: "/admin/faturas", label: "Faturas" },
      ]}
    >
      {children}
    </AreaShell>
  );
}
