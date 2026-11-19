import { AreaShell } from "@/components/area/AreaShell";
import { auth } from "@/auth";
import { requireAdmin } from "@/server/session";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  const s = await auth();
  return (
    <AreaShell
      titulo="Painel admin"
      nome={s?.user?.name?.split(" ")[0] ?? s?.user?.email ?? ""}
      nav={[
        { href: "/admin", label: "Resumo" },
        { href: "/admin/empresas", label: "Empresas" },
        { href: "/admin/planos", label: "Planos" },
        { href: "/admin/posts", label: "Posts" },
        { href: "/admin/rotina-semanal", label: "Rotina semanal" },
        { href: "/admin/campanhas", label: "Campanhas" },
        { href: "/admin/indicadores", label: "Indicadores" },
        { href: "/admin/faturas", label: "Faturas" },
      ]}
    >
      {children}
    </AreaShell>
  );
}
