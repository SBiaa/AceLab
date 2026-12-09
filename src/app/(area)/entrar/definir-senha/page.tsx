import Link from "next/link";
import { Star } from "@/components/ui/Star";
import { destinoSeguro } from "@/lib/destino";
import { SenhaForm } from "./SenhaForm";

export const metadata = { title: "Criar senha — Ace", robots: { index: false } };

export default async function DefinirSenhaPage({
  searchParams,
}: {
  searchParams: Promise<{ email?: string; token?: string; voltar?: string }>;
}) {
  const { email, token, voltar } = await searchParams;
  const valido = Boolean(email && token);

  return (
    <div className="a-login">
      <section className="a-card a-stack">
        <div className="a-row" style={{ justifyContent: "flex-start" }}>
          <Star size={26} color="plum" />
          <h1 style={{ fontSize: "1.6rem" }}>Escolha sua senha</h1>
        </div>
        {valido ? (
          <>
            <p className="a-muted">Use pelo menos 8 caracteres, com letras e números. Depois é só entrar com o seu e-mail e essa senha.</p>
            <SenhaForm email={email!} token={token!} voltar={destinoSeguro(voltar) ?? ""} />
          </>
        ) : (
          <>
            <p>Esse link está incompleto. Peça um novo.</p>
            <Link className="a-btn ghost" href="/entrar/esqueci">
              Pedir novo link
            </Link>
          </>
        )}
      </section>
    </div>
  );
}
