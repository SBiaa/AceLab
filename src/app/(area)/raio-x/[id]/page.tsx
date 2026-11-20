import Link from "next/link";
import { notFound } from "next/navigation";
import { getOrm } from "@/db";
import { Card, ProgressBar } from "@/components/area/ui";
import { whatsappAceLink } from "@/lib/plano-itens";
import { faixaDaNota, prioridadesPorId } from "@/lib/raio-x";
import { AcessoNegadoError } from "@/server/dal";
import { getRaioX } from "@/server/dal-leads";
import { requireUser } from "@/server/session";

export const metadata = { title: "Seu Raio-X — Ace", robots: { index: false } };
const UUID = /^[0-9a-f-]{36}$/i;

export default async function RaioXResultado({ params }: { params: Promise<{ id: string }> }) {
  const actor = await requireUser();
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  let rx;
  try {
    rx = await getRaioX(getOrm(), actor, id);
  } catch (e) {
    if (e instanceof AcessoNegadoError) notFound(); // não revela se existe
    throw e;
  }
  if (!rx) notFound();
  const nota = rx.notaX10 / 10;
  const prioridades = prioridadesPorId(rx.prioridades);
  const zap = whatsappAceLink(`Oi, Ace! Fiz o Raio-X do ${rx.nomeNegocio} e tirei ${nota.toFixed(1).replace(".", ",")}. Quero ajuda com as prioridades.`);
  const voltar = actor.papel === "lead" ? "/lead" : actor.papel === "admin" ? "/admin/leads" : "/cliente";

  return (
    <main className="a-main" style={{ maxWidth: 720 }}>
      <Link href={voltar}>← Voltar</Link>
      <div className="a-stack">
        <span className="a-label">Raio-X · {rx.nomeNegocio}</span>
        <h1>Sua nota: {nota.toFixed(1).replace(".", ",")} de 10</h1>
        <p style={{ fontWeight: 600 }}>{faixaDaNota(nota)}</p>
        <ProgressBar value={rx.notaX10} max={100} label={`Nota ${nota.toFixed(1)} de 10`} />
        <p className="a-hint">Com base nas suas respostas. É um retrato rápido, não uma auditoria completa.</p>
      </div>

      <Card>
        <div className="a-stack">
          <h2>As 3 prioridades para você</h2>
          {prioridades.length === 0 ? (
            <p>Você marcou “sim” em tudo. Parabéns! O próximo passo é transformar essa presença em mais clientes.</p>
          ) : (
            <ol className="a-list">
              {prioridades.map((p, i) => (
                <li key={p.id} className="a-item" style={{ justifyContent: "flex-start", gap: 14 }}>
                  <span className="a-big" style={{ fontSize: "1.6rem" }}>
                    {i + 1}
                  </span>
                  <div>
                    <strong>{p.titulo}</strong>
                    <p className="a-muted">{p.acao}</p>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </div>
      </Card>

      <Card soft>
        <div className="a-row">
          <div>
            <h2>Quer ajuda para resolver isso?</h2>
            <p className="a-muted">A gente cuida do Google, do Instagram e do WhatsApp para você.</p>
          </div>
          <a className="a-btn accent" href={zap} target="_blank" rel="noopener noreferrer">
            Falar com a Ace
          </a>
        </div>
      </Card>
    </main>
  );
}
