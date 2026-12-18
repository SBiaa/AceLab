import { AreaShell } from "@/components/area/AreaShell";
import { auth } from "@/auth";
import { getOrm } from "@/db";
import { listFerramentasDoUsuario } from "@/server/acesso";
import { requireUser } from "@/server/session";

const MINHA_AREA = { admin: "/admin", cliente: "/cliente", lead: "/lead" } as const;

/** Ferramentas: aberta a qualquer logado; cada ferramenta confere o próprio acesso (requireFerramenta). */
export default async function FerramentasLayout({ children }: { children: React.ReactNode }) {
  const actor = await requireUser();
  const [s, ferramentas] = await Promise.all([auth(), listFerramentasDoUsuario(getOrm(), actor)]);
  const insights = ferramentas.find((f) => f.chave === "insights");
  return (
    <AreaShell
      titulo="Ferramentas"
      inicio="/ferramentas"
      nome={s?.user?.name?.split(" ")[0] ?? s?.user?.email ?? ""}
      nav={[
        { href: "/ferramentas", label: "Ferramentas", curto: "Todas", icon: "ferramentas" },
        ...(insights?.liberada
          ? [
              {
                href: "/ferramentas/insights",
                label: "Insights",
                icon: "insights" as const,
                children: [
                  { href: "/ferramentas/insights", label: "Painel" },
                  { href: "/ferramentas/insights/novo", label: "Registrar post" },
                  { href: "/ferramentas/insights/perfis", label: "Minhas redes" },
                  { href: "/ferramentas/insights/relatorio", label: "Relatório" },
                ],
              },
            ]
          : []),
        { href: MINHA_AREA[actor.papel], label: "Minha área", curto: "Área", icon: "inicio" },
      ]}
    >
      {children}
    </AreaShell>
  );
}
