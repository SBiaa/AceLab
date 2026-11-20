import Link from "next/link";
import { auth } from "@/auth";
import { getOrm } from "@/db";
import { Card, EmptyState } from "@/components/area/ui";
import { formatDate } from "@/lib/format";
import { whatsappAceLink } from "@/lib/plano-itens";
import { listKits, listRaioX } from "@/server/dal-leads";
import { requireUser } from "@/server/session";

export default async function LeadInicio() {
  const actor = await requireUser();
  const s = await auth();
  const db = getOrm();
  const [raios, kits] = await Promise.all([listRaioX(db, actor), listKits(db, actor)]);
  const primeiroNome = s?.user?.name?.split(" ")[0];

  return (
    <>
      <div className="a-stack">
        <h1>Olá{primeiroNome ? `, ${primeiroNome}` : ""} ✦</h1>
        <p className="a-muted">Suas ferramentas grátis para o seu negócio ser mais encontrado.</p>
      </div>

      <div className="a-grid c2">
        <Card>
          <div className="a-stack">
            <h2>Raio-X do seu negócio</h2>
            <p className="a-muted">Sua nota de presença digital, de 0 a 10, com as 3 prioridades.</p>
            <Link className="a-btn" href="/raio-x">
              {raios.length ? "Fazer de novo" : "Fazer meu Raio-X"}
            </Link>
          </div>
        </Card>
        <Card>
          <div className="a-stack">
            <h2>Kit de avaliações no Google</h2>
            <p className="a-muted">Um QR code e um cartaz para imprimir e pedir avaliações aos seus clientes.</p>
            <Link className="a-btn" href="/lead/kit">
              Gerar meu kit
            </Link>
          </div>
        </Card>
      </div>

      <Card>
        <div className="a-stack">
          <h2>Seus resultados</h2>
          {raios.length === 0 && kits.length === 0 ? (
            <EmptyState>Quando você usar uma ferramenta, o resultado fica guardado aqui ✦</EmptyState>
          ) : (
            <ul className="a-list">
              {raios.map((r) => (
                <li key={r.id} className="a-item">
                  <div>
                    <strong>Raio-X · {r.nomeNegocio}</strong>
                    <p className="a-hint">
                      Nota {(r.notaX10 / 10).toFixed(1).replace(".", ",")} · {formatDate(r.criadoEm)}
                    </p>
                  </div>
                  <Link className="a-btn ghost sm" href={`/raio-x/${r.id}`}>
                    Ver
                  </Link>
                </li>
              ))}
              {kits.map((k) => (
                <li key={k.id} className="a-item">
                  <div>
                    <strong>Kit de avaliações · {k.nomeNegocio}</strong>
                    <p className="a-hint">{formatDate(k.criadoEm)}</p>
                  </div>
                  <Link className="a-btn ghost sm" href={`/lead/kit/${k.id}`}>
                    Abrir
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </Card>

      <Card soft>
        <div className="a-row">
          <div>
            <h2>Quer a Ace cuidando de tudo?</h2>
            <p className="a-muted">Google, Instagram, WhatsApp e anúncios, com acompanhamento mensal.</p>
          </div>
          <a className="a-btn accent" href={whatsappAceLink("Oi, Ace! Fiz as ferramentas grátis e quero conversar sobre os planos.")} target="_blank" rel="noopener noreferrer">
            Falar com a Ace
          </a>
        </div>
      </Card>
    </>
  );
}
