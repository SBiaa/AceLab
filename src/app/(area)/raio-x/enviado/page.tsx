import Link from "next/link";
import { Star } from "@/components/ui/Star";

export const metadata = { title: "Seu Raio-X está pronto — Ace", robots: { index: false } };

export default function RaioXEnviado() {
  return (
    <div className="a-login">
      <section className="a-card a-stack">
        <Star size={30} color="crimson" />
        <h1 style={{ fontSize: "1.6rem" }}>Seu Raio-X está pronto!</h1>
        <p>Enviamos um link para o seu e-mail. Clique nele, escolha uma senha e veja a sua nota e as 3 prioridades. O link vale por 24 horas.</p>
        <p className="a-muted">Não chegou? Veja a caixa de spam.</p>
        <Link className="a-btn ghost" href="/">
          Voltar ao site
        </Link>
      </section>
    </div>
  );
}
