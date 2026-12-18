import Link from "next/link";
import { Suspense } from "react";
import { Star } from "@/components/ui/Star";
import { signOut } from "@/auth";
import { Icon } from "./icons";
import { MenuDismiss } from "./MenuDismiss";
import { NavLinks, SubNav, type NavItem } from "./NavLinks";

export type { NavItem };

export function AreaShell({
  nav,
  nome,
  titulo,
  inicio,
  topo,
  children,
}: {
  nav: NavItem[];
  nome: string;
  titulo: string;
  /** Para onde a marca leva (início da própria área, não o site). */
  inicio?: string;
  /** Conteúdo extra no cabeçalho (ex.: seletor de empresa). */
  topo?: React.ReactNode;
  children: React.ReactNode;
}) {
  const inicial = (nome.trim()[0] ?? "?").toUpperCase();
  return (
    <>
      <a href="#conteudo" className="a-skip">
        Pular para o conteúdo
      </a>
      <header className="a-top">
        <div className="a-top-in">
          <Link href={inicio ?? nav[0]?.href ?? "/"} className="a-brand">
            <Star size={22} color="white" /> Ace <span className="a-brand-sub">{titulo}</span>
          </Link>
          <div className="a-who">
            {topo && <Suspense>{topo}</Suspense>}
            <details className="a-menu">
              <summary aria-label={`Menu da conta de ${nome}`}>
                <span className="a-avatar" aria-hidden="true">
                  {inicial}
                </span>
                <span className="a-menu-nome">{nome}</span>
              </summary>
              <div className="a-menu-pop">
                <a href="/" target="_blank" rel="noopener noreferrer">
                  <Icon name="site" size={18} /> Site da Ace
                </a>
                <form
                  action={async () => {
                    "use server";
                    await signOut({ redirectTo: "/entrar" });
                  }}
                >
                  <button type="submit">
                    <Icon name="sair" size={18} /> Sair
                  </button>
                </form>
              </div>
            </details>
            <MenuDismiss />
          </div>
        </div>
        <NavLinks nav={nav} />
      </header>
      <main className="a-main" id="conteudo">
        <SubNav nav={nav} />
        {children}
      </main>
    </>
  );
}
