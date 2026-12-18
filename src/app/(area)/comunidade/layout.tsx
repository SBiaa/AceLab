import { AreaShell } from "@/components/area/AreaShell";
import { auth } from "@/auth";
import { requireFerramenta } from "@/server/session";

const MINHA_AREA = { admin: "/admin", cliente: "/cliente", lead: "/lead" } as const;

/** Comunidade: aberta a qualquer usuário logado (lead, cliente ou admin). */
export default async function ComunidadeLayout({ children }: { children: React.ReactNode }) {
  const actor = await requireFerramenta("comunidade");
  const s = await auth();
  return (
    <AreaShell
      titulo="Comunidade"
      inicio="/comunidade"
      nome={s?.user?.name?.split(" ")[0] ?? s?.user?.email ?? ""}
      nav={[
        { href: "/comunidade", label: "Termômetro", icon: "comunidade" },
        { href: "/comunidade/novo", label: "Publicar", icon: "mais" },
        { href: "/comunidade/perfil", label: "Meu perfil", curto: "Perfil", icon: "conta" },
        { href: MINHA_AREA[actor.papel], label: "Minha área", curto: "Área", icon: "inicio" },
      ]}
    >
      {children}
    </AreaShell>
  );
}
