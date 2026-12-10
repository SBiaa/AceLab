"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "./icons";

export type NavItem = {
  href: string;
  label: string;
  /** Rótulo curto para a barra do celular. */
  curto?: string;
  icon?: IconName;
  /** Número de pendências (bolinha no item). */
  badge?: number;
  /** Bolinha de alerta sem número (ex.: fatura atrasada). */
  alerta?: boolean;
  /** Sub-telas agrupadas neste item: aparecem como abas no topo da página. */
  children?: { href: string; label: string }[];
};

function casa(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(href + "/");
}

/** Item ativo: o mais específico que casa com a URL, olhando também as sub-telas do grupo. */
export function itemAtivo(nav: NavItem[], pathname: string): NavItem | undefined {
  let melhor: { item: NavItem; len: number } | undefined;
  for (const n of nav) {
    for (const h of [n.href, ...(n.children ?? []).map((c) => c.href)]) {
      if (casa(pathname, h) && (!melhor || h.length > melhor.len)) melhor = { item: n, len: h.length };
    }
  }
  return melhor?.item;
}

function Badge({ n }: { n: NavItem }) {
  if (n.badge && n.badge > 0)
    return (
      <span className="a-badge" aria-label={`${n.badge} pendente${n.badge > 1 ? "s" : ""}`}>
        {n.badge}
      </span>
    );
  if (n.alerta) return <span className="a-badge dot" aria-label="requer atenção" />;
  return null;
}

/** Menu do topo (desktop) — e, quando os itens têm ícone, a barra fixa no rodapé do celular. */
export function NavLinks({ nav }: { nav: NavItem[] }) {
  const pathname = usePathname();
  const ativo = itemAtivo(nav, pathname);
  const comIcones = nav.every((n) => n.icon);
  return (
    <>
      <nav className={`a-nav${comIcones ? " has-tabbar" : ""}`} aria-label="Menu principal">
        {nav.map((n) => (
          <Link key={n.href} href={n.href} aria-current={ativo === n ? "page" : undefined}>
            {n.label}
            <Badge n={n} />
          </Link>
        ))}
      </nav>
      {comIcones && (
        <nav className="a-tabbar" aria-label="Menu principal">
          {nav.map((n) => (
            <Link key={n.href} href={n.href} aria-current={ativo === n ? "page" : undefined}>
              <span className="a-tabbar-ic">
                <Icon name={n.icon!} />
                <Badge n={n} />
              </span>
              {n.curto ?? n.label}
            </Link>
          ))}
        </nav>
      )}
    </>
  );
}

/** Abas das sub-telas do grupo ativo (ex.: Resultados → Postagens, Campanhas…). */
export function SubNav({ nav }: { nav: NavItem[] }) {
  const pathname = usePathname();
  const ativo = itemAtivo(nav, pathname);
  if (!ativo?.children?.length) return null;
  const sub = [...ativo.children].sort((a, b) => b.href.length - a.href.length).find((c) => casa(pathname, c.href));
  return (
    <nav className="a-subnav no-print" aria-label={ativo.label}>
      {ativo.children.map((c) => (
        <Link key={c.href} href={c.href} aria-current={sub === c ? "page" : undefined}>
          {c.label}
        </Link>
      ))}
    </nav>
  );
}
