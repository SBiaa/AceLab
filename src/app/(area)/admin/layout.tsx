import { AreaShell } from "@/components/area/AreaShell";
import { auth } from "@/auth";
import { getOrm } from "@/db";
import { contarAvisosAdmin } from "@/server/dal-aprovacao";
import { requireAdmin } from "@/server/session";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const actor = await requireAdmin();
  const [s, avisos] = await Promise.all([auth(), contarAvisosAdmin(getOrm(), actor)]);
  return (
    <AreaShell
      titulo="Painel admin"
      nome={s?.user?.name?.split(" ")[0] ?? s?.user?.email ?? ""}
      nav={[
        { href: "/admin", label: "Resumo" },
        { href: "/admin/aprovacoes", label: avisos.total > 0 ? `Aprovações (${avisos.total})` : "Aprovações" },
        { href: "/admin/empresas", label: "Empresas" },
        { href: "/admin/planos", label: "Planos" },
        { href: "/admin/posts", label: "Posts" },
        { href: "/admin/rotina-semanal", label: "Rotina semanal" },
        { href: "/admin/campanhas", label: "Campanhas" },
        { href: "/admin/indicadores", label: "Indicadores" },
        { href: "/admin/metas", label: "Metas" },
        { href: "/admin/faturas", label: "Faturas" },
      ]}
    >
      {children}
    </AreaShell>
  );
}
