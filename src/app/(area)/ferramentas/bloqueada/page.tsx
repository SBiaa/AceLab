import Link from "next/link";
import { getOrm } from "@/db";
import { Card, PageHeader } from "@/components/area/ui";
import { getFerramenta, quemPode, regraDe } from "@/lib/ferramentas";
import { whatsappAceLink } from "@/lib/plano-itens";
import { regrasSalvas } from "@/server/acesso";
import { requireUser } from "@/server/session";

/** Para onde `requireFerramenta` manda quem não tem acesso: explica quem pode usar e como liberar. */
export default async function BloqueadaPage({ searchParams }: { searchParams: Promise<{ f?: string }> }) {
  await requireUser();
  const { f: chave } = await searchParams;
  const f = chave ? getFerramenta(chave) : undefined;
  const regra = f ? regraDe(f, (await regrasSalvas(getOrm())).get(f.chave)) : null;
  const paraAssinante = regra?.ativa && regra.niveis.includes("assinante");
  const nome = f?.nome ?? "esta ferramenta";

  return (
    <>
      <PageHeader titulo={f ? f.nome : "Ferramenta indisponível"} sub={f?.descricao} />
      <Card soft>
        <div className="a-stack">
          <p>{regra ? quemPode(regra) : "Não encontramos essa ferramenta."}</p>
          {paraAssinante && <p className="a-muted">Com a assinatura da plataforma você libera esta e as próximas ferramentas exclusivas.</p>}
          <div className="a-row" style={{ justifyContent: "flex-start" }}>
            {regra?.ativa && (
              <a className="a-btn accent" href={whatsappAceLink(`Oi! Quero liberar ${nome} na plataforma da Ace.`)} target="_blank" rel="noopener noreferrer">
                Falar com a Ace no WhatsApp
              </a>
            )}
            <Link className="a-btn ghost" href="/ferramentas">
              Ver todas as ferramentas
            </Link>
          </div>
        </div>
      </Card>
    </>
  );
}
