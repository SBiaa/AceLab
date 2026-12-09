import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { Star } from "@/components/ui/Star";
import { LoginForm } from "./LoginForm";

export default async function EntrarPage({ searchParams }: { searchParams: Promise<{ voltar?: string }> }) {
  const [{ voltar }, session] = await Promise.all([searchParams, auth()]);
  if (session?.user) redirect(session.user.papel === "admin" ? "/admin" : session.user.papel === "lead" ? "/lead" : "/cliente");

  return (
    <div className="a-login">
      <section className="a-card a-stack">
        <div className="a-row" style={{ justifyContent: "flex-start" }}>
          <Star size={26} color="plum" />
          <h1 style={{ fontSize: "1.6rem" }}>Entrar na sua área</h1>
        </div>
        <p className="a-muted">
          Digite o e-mail e a senha que você criou. Ainda não tem senha? Use “Esqueci minha senha” e a gente manda um link para criar.
        </p>
        <LoginForm voltar={voltar ?? ""} />
        <p className="a-hint">
          Ao entrar, você concorda com a nossa <a href="/privacidade">política de privacidade</a>.
        </p>
        <p className="a-hint">
          Ainda não é cliente? <a href="/entrar/cadastro">Crie seu acesso grátis</a> e faça o Raio-X do seu negócio.
        </p>
      </section>
    </div>
  );
}
