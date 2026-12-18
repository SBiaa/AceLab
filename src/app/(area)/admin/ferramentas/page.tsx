import Link from "next/link";
import { getOrm } from "@/db";
import { SubmitButton } from "@/components/area/SubmitButton";
import { Toast } from "@/components/area/Toast";
import { Card, PageHeader, StatusPill } from "@/components/area/ui";
import { FERRAMENTAS, getFerramenta, NIVEIS, NIVEIS_ORDEM, regraDe, type Ferramenta } from "@/lib/ferramentas";
import { regrasSalvas } from "@/server/acesso";
import { requireAdmin } from "@/server/session";
import { salvarAcessoFerramenta } from "../actions-ferramentas";

const opcao = { display: "flex", gap: 8, alignItems: "center", minHeight: 40, fontWeight: 400 } as const;

export default async function FerramentasAdmin() {
  await requireAdmin();
  const salvas = await regrasSalvas(getOrm());

  return (
    <>
      <Toast />
      <PageHeader
        titulo="Ferramentas"
        sub="Escolha quem pode usar cada ferramenta. Vale na hora, sem publicar o site de novo. Você (admin) sempre vê tudo."
      >
        <Link className="a-btn ghost sm" href="/ferramentas">
          Ver como membro
        </Link>
      </PageHeader>
      <Card soft>
        <ul className="a-list">
          {NIVEIS_ORDEM.map((n) => (
            <li key={n}>
              <strong>{NIVEIS[n].label}:</strong> {NIVEIS[n].ajuda}
            </li>
          ))}
        </ul>
      </Card>
      {(FERRAMENTAS as readonly Ferramenta[]).map((f) => {
        const regra = regraDe(f, salvas.get(f.chave));
        const pai = f.dentroDe ? getFerramenta(f.dentroDe) : null;
        return (
          <Card key={f.chave}>
            <form action={salvarAcessoFerramenta} className="a-stack">
              <input type="hidden" name="chave" value={f.chave} />
              <div className="a-row">
                <div>
                  <h2 style={{ margin: 0 }}>{f.nome}</h2>
                  <p className="a-hint">
                    {f.descricao}
                    {pai && ` Parte de “${pai.nome}”: quem não tem acesso à ferramenta principal também não chega aqui.`}
                  </p>
                </div>
                <StatusPill tone={!regra.ativa ? "off" : salvas.has(f.chave) ? "info" : "ok"}>
                  {!regra.ativa ? "Desligada" : salvas.has(f.chave) ? "Personalizada" : "Padrão"}
                </StatusPill>
              </div>
              {f.publica ? (
                <p className="a-hint">Página pública (qualquer visitante, sem login): aqui você só liga ou desliga.</p>
              ) : (
                <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
                  <legend className="a-label" style={{ marginBottom: 4 }}>
                    Quem pode usar
                  </legend>
                  <div className="a-row" style={{ justifyContent: "flex-start", gap: 20 }}>
                    {NIVEIS_ORDEM.map((n) => (
                      <label key={n} style={opcao}>
                        <input type="checkbox" name="niveis" value={n} defaultChecked={regra.niveis.includes(n)} style={{ width: 20, height: 20 }} />
                        {NIVEIS[n].label}
                      </label>
                    ))}
                  </div>
                </fieldset>
              )}
              {f.publica && regra.niveis.map((n) => <input key={n} type="hidden" name="niveis" value={n} />)}
              <div className="a-row">
                <label style={opcao}>
                  <input type="checkbox" name="ativa" value="sim" defaultChecked={regra.ativa} style={{ width: 20, height: 20 }} />
                  Ferramenta ligada
                </label>
                <SubmitButton className="a-btn sm" pendente="Salvando…">
                  Salvar
                </SubmitButton>
              </div>
            </form>
          </Card>
        );
      })}
    </>
  );
}
