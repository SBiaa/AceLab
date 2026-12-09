import { Star } from "@/components/ui/Star";
import { EsqueciForm } from "./EsqueciForm";

export const metadata = { title: "Esqueci minha senha — Ace", robots: { index: false } };

export default function EsqueciPage() {
  return (
    <div className="a-login">
      <section className="a-card a-stack">
        <div className="a-row" style={{ justifyContent: "flex-start" }}>
          <Star size={26} color="plum" />
          <h1 style={{ fontSize: "1.6rem" }}>Criar ou trocar a senha</h1>
        </div>
        <p className="a-muted">Digite o seu e-mail. Se ele estiver cadastrado, a gente manda um link para você escolher a senha.</p>
        <EsqueciForm />
      </section>
    </div>
  );
}
