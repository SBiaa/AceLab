import Link from "next/link";
import { Star } from "@/components/ui/Star";
import { CadastroForm } from "./CadastroForm";

export const metadata = { title: "Criar acesso grátis — Ace" };

export default function CadastroPage() {
  return (
    <div className="a-login">
      <section className="a-card a-stack">
        <div className="a-row" style={{ justifyContent: "flex-start" }}>
          <Star size={26} color="plum" />
          <h1 style={{ fontSize: "1.6rem" }}>Acesso grátis</h1>
        </div>
        <p className="a-muted">
          Faça o Raio-X do seu negócio e gere o kit para pedir avaliações no Google. A gente manda um link para o seu e-mail e você escolhe a sua senha.
        </p>
        <CadastroForm />
        <p className="a-hint">
          Já é cliente? <Link href="/entrar">Entre aqui</Link>.
        </p>
      </section>
    </div>
  );
}
