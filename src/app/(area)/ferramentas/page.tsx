import Link from "next/link";
import { getOrm } from "@/db";
import { Icon } from "@/components/area/icons";
import { Card, PageHeader, StatusPill } from "@/components/area/ui";
import { quemPode } from "@/lib/ferramentas";
import { listFerramentasDoUsuario } from "@/server/acesso";
import { requireUser } from "@/server/session";

export default async function FerramentasPage() {
  const actor = await requireUser();
  const todas = await listFerramentasDoUsuario(getOrm(), actor);
  // Sub-recursos (ex.: relatório) aparecem dentro da ferramenta; desligadas somem para quem não é admin.
  const visiveis = todas.filter((f) => !f.dentroDe && (f.regra.ativa || actor.papel === "admin"));

  return (
    <>
      <PageHeader titulo="Suas ferramentas" sub="Tudo o que a Ace preparou para o seu negócio crescer nas redes." />
      <div className="a-grid c2">
        {visiveis.map((f) => (
          <Card key={f.chave} soft={!f.liberada}>
            <div className="a-stack">
              <div className="a-row" style={{ justifyContent: "flex-start", gap: 10 }}>
                <Icon name={f.liberada ? f.icone : "cadeado"} />
                <h2 style={{ margin: 0 }}>{f.nome}</h2>
                {!f.regra.ativa && <StatusPill tone="off">Desligada (só admin vê)</StatusPill>}
              </div>
              <p className="a-muted">{f.descricao}</p>
              {f.liberada ? (
                <div>
                  <Link className="a-btn sm" href={f.href}>
                    Abrir
                  </Link>
                </div>
              ) : (
                <>
                  <p className="a-hint">{quemPode(f.regra)}</p>
                  <div>
                    <Link className="a-btn ghost sm" href={`/ferramentas/bloqueada?f=${f.chave}`}>
                      Quero liberar
                    </Link>
                  </div>
                </>
              )}
            </div>
          </Card>
        ))}
      </div>
    </>
  );
}
