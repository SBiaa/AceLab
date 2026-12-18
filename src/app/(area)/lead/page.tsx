import Link from "next/link";
import { auth } from "@/auth";
import { getOrm } from "@/db";
import { Card, EmptyState } from "@/components/area/ui";
import { formatDate } from "@/lib/format";
import { whatsappAceLink } from "@/lib/plano-itens";
import { Icon } from "@/components/area/icons";
import { quemPode } from "@/lib/ferramentas";
import { listFerramentasDoUsuario } from "@/server/acesso";
import { listKits, listRaioX } from "@/server/dal-leads";
import { requireUser } from "@/server/session";

export default async function LeadInicio() {
  const actor = await requireUser();
  const s = await auth();
  const db = getOrm();
  const [raios, kits, ferramentas] = await Promise.all([listRaioX(db, actor), listKits(db, actor), listFerramentasDoUsuario(db, actor)]);
  const vitrine = ferramentas.filter((f) => !f.dentroDe && f.regra.ativa);
  const primeiroNome = s?.user?.name?.split(" ")[0];

  return (
    <>
      <div className="a-stack">
        <h1>Olá{primeiroNome ? `, ${primeiroNome}` : ""} ✦</h1>
        <p className="a-muted">Suas ferramentas para o seu negócio ser mais encontrado e vender mais.</p>
      </div>

      <div className="a-grid c2">
        {vitrine.map((f) => (
          <Card key={f.chave} soft={!f.liberada}>
            <div className="a-stack">
              <div className="a-row" style={{ justifyContent: "flex-start", gap: 10 }}>
                <Icon name={f.liberada ? f.icone : "cadeado"} />
                <h2 style={{ margin: 0 }}>{f.nome}</h2>
              </div>
              <p className="a-muted">{f.descricao}</p>
              {f.liberada ? (
                <div>
                  <Link className="a-btn" href={f.href}>
                    {f.chave === "raio_x" ? (raios.length ? "Fazer de novo" : "Fazer meu Raio-X") : "Abrir"}
                  </Link>
                </div>
              ) : (
                <>
                  <p className="a-hint">{quemPode(f.regra)}</p>
                  <div>
                    <Link className="a-btn ghost" href={`/ferramentas/bloqueada?f=${f.chave}`}>
                      Quero liberar
                    </Link>
                  </div>
                </>
              )}
            </div>
          </Card>
        ))}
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
