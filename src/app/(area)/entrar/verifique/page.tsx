import Link from "next/link";
import { Star } from "@/components/ui/Star";

export default function VerifiquePage() {
  return (
    <div className="a-login">
      <section className="a-card a-stack">
        <Star size={30} color="crimson" />
        <h1 style={{ fontSize: "1.6rem" }}>Olhe seu e-mail</h1>
        <p>
          Se esse e-mail estiver cadastrado na Ace, enviamos um link para você escolher a senha. Ele vale por 24 horas.
        </p>
        <p className="a-muted">Não chegou? Veja a caixa de spam ou peça um novo link.</p>
        <Link className="a-btn ghost" href="/entrar">
          Voltar
        </Link>
      </section>
    </div>
  );
}
