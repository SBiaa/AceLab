import { notFound } from "next/navigation";
import { connection } from "next/server";
import { auth } from "@/auth";
import { getOrm } from "@/db";
import { ferramentaPublicaAtiva } from "@/server/acesso";
import { Star } from "@/components/ui/Star";
import { RaioXForm } from "./RaioXForm";

export const metadata = {
  title: "Raio-X do seu negócio — Ace",
  description: "Descubra em 2 minutos como está a presença digital do seu negócio, de 0 a 10, e as 3 prioridades para melhorar. Grátis.",
  robots: { index: true, follow: true },
};

export default async function RaioXPage() {
  await connection(); // o liga/desliga vem do banco: consulta por visita, nunca no build
  if (!(await ferramentaPublicaAtiva(getOrm(), "raio_x"))) notFound();
  const sessao = await auth();
  return (
    <main className="a-main" style={{ maxWidth: 720 }}>
      <div className="a-stack">
        <div className="a-row" style={{ justifyContent: "flex-start" }}>
          <Star size={28} color="crimson" />
          <span className="a-label">Grátis · 2 minutos</span>
        </div>
        <h1>Raio-X do seu negócio</h1>
        <p className="a-muted">
          Responda 12 perguntas rápidas e descubra sua nota de presença digital, de 0 a 10, com as 3 coisas que mais vão ajudar você a ser encontrado e a vender mais.
        </p>
      </div>
      <RaioXForm logado={Boolean(sessao?.user)} />
    </main>
  );
}
