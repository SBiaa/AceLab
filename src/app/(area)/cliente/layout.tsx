import { AreaShell } from "@/components/area/AreaShell";
import { EmpresaSelect } from "@/components/area/EmpresaSelect";
import { auth } from "@/auth";
import { getOrm } from "@/db";
import { listFaturasDaEmpresa } from "@/server/dal";
import { listPostsParaAprovar } from "@/server/dal-aprovacao";
import { getEmpresaAtual, requireCliente } from "@/server/session";

export default async function ClienteLayout({ children }: { children: React.ReactNode }) {
  const actor = await requireCliente();
  const [s, { atual, lista }] = await Promise.all([auth(), getEmpresaAtual(actor)]);
  const nome = s?.user?.name?.split(" ")[0] ?? s?.user?.email ?? "";

  // Pendências para as bolinhas do menu (da empresa escolhida no seletor).
  const db = getOrm();
  const [paraAprovar, faturas] = atual
    ? await Promise.all([listPostsParaAprovar(db, actor, atual.id), listFaturasDaEmpresa(db, actor, atual.id)])
    : [[], []];
  const atrasada = faturas.some((f) => f.status === "atrasada");

  return (
    <AreaShell
      titulo="Área do cliente"
      nome={nome}
      inicio="/cliente"
      topo={<EmpresaSelect lista={lista.map((e) => ({ id: e.id, nome: e.nome }))} atualId={atual?.id ?? null} />}
      nav={[
        { href: "/cliente", label: "Início", icon: "inicio" },
        { href: "/cliente/aprovacao", label: "Aprovar", icon: "aprovar", badge: paraAprovar.length },
        {
          href: "/cliente/posts",
          label: "Resultados",
          icon: "resultados",
          children: [
            { href: "/cliente/posts", label: "Postagens" },
            { href: "/cliente/campanhas", label: "Campanhas" },
            { href: "/cliente/metas", label: "Metas" },
            { href: "/cliente/relatorio", label: "Relatório" },
          ],
        },
        { href: "/cliente/pedidos", label: "Pedidos", icon: "pedidos" },
        { href: "/ferramentas", label: "Ferramentas", curto: "Ferram.", icon: "ferramentas" },
        {
          href: "/cliente/plano",
          label: "Minha conta",
          curto: "Conta",
          icon: "conta",
          alerta: atrasada,
          children: [
            { href: "/cliente/plano", label: "Meu plano" },
            { href: "/cliente/financeiro", label: "Financeiro" },
            { href: "/cliente/arquivos", label: "Arquivos" },
            { href: "/cliente/linha-do-tempo", label: "Linha do tempo" },
          ],
        },
      ]}
    >
      {children}
    </AreaShell>
  );
}
