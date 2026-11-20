import { AreaShell } from "@/components/area/AreaShell";
import { auth } from "@/auth";
import { requireCliente } from "@/server/session";

export default async function ClienteLayout({ children }: { children: React.ReactNode }) {
  await requireCliente();
  const s = await auth();
  const nome = s?.user?.name?.split(" ")[0] ?? s?.user?.email ?? "";
  return (
    <AreaShell
      titulo="Área do cliente"
      nome={nome}
      nav={[
        { href: "/cliente", label: "Início" },
        { href: "/cliente/aprovacao", label: "Aprovar posts" },
        { href: "/cliente/posts", label: "Postagens" },
        { href: "/cliente/campanhas", label: "Campanhas" },
        { href: "/cliente/metas", label: "Metas" },
        { href: "/cliente/relatorio", label: "Relatório" },
        { href: "/cliente/linha-do-tempo", label: "Linha do tempo" },
        { href: "/cliente/pedidos", label: "Pedidos" },
        { href: "/cliente/arquivos", label: "Arquivos" },
        { href: "/cliente/plano", label: "Meu plano" },
        { href: "/cliente/financeiro", label: "Financeiro" },
      ]}
    >
      {children}
    </AreaShell>
  );
}
