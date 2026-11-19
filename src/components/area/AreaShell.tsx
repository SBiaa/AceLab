import Link from "next/link";
import { Star } from "@/components/ui/Star";
import { signOut } from "@/auth";
import { NavLinks } from "./NavLinks";

export type NavItem = { href: string; label: string };

export function AreaShell({
  nav,
  nome,
  titulo,
  children,
}: {
  nav: NavItem[];
  nome: string;
  titulo: string;
  children: React.ReactNode;
}) {
  return (
    <>
      <header className="a-top">
        <div className="a-top-in">
          <Link href="/" className="a-brand">
            <Star size={22} color="white" /> Ace{" "}
            <span style={{ fontSize: ".8rem", opacity: 0.8, fontFamily: "var(--font-poppins)" }}>{titulo}</span>
          </Link>
          <div className="a-who">
            <span>{nome}</span>
            <form
              action={async () => {
                "use server";
                await signOut({ redirectTo: "/entrar" });
              }}
            >
              <button className="a-btn ondark sm" type="submit">
                Sair
              </button>
            </form>
          </div>
        </div>
        <NavLinks nav={nav} />
      </header>
      <main className="a-main">{children}</main>
    </>
  );
}
