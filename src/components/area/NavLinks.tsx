"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function NavLinks({ nav }: { nav: { href: string; label: string }[] }) {
  const pathname = usePathname();
  // O item mais específico que casa com a URL atual fica marcado.
  const ativo = [...nav]
    .sort((a, b) => b.href.length - a.href.length)
    .find((n) => pathname === n.href || pathname.startsWith(n.href + "/"))?.href;
  return (
    <nav className="a-nav" aria-label="Menu principal">
      {nav.map((n) => (
        <Link key={n.href} href={n.href} aria-current={ativo === n.href ? "page" : undefined}>
          {n.label}
        </Link>
      ))}
    </nav>
  );
}
