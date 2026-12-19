import { getOrm } from "@/db";
import { SubmitButton } from "@/components/area/SubmitButton";
import { Toast } from "@/components/area/Toast";
import { Card, PageHeader } from "@/components/area/ui";
import { CANAIS, FATURAMENTO, RAMOS, TEMPO_MERCADO, UFS } from "@/lib/comunidade-tags";
import { getPerfil } from "@/server/dal-comunidade";
import { requireFerramenta } from "@/server/session";
import { salvarMeuPerfil } from "../actions";

const opcao = { display: "flex", gap: 8, alignItems: "center", minHeight: 40, fontWeight: 400 } as const;

export default async function PerfilPage() {
  const actor = await requireFerramenta("comunidade");
  const p = await getPerfil(getOrm(), actor);

  return (
    <>
      <Toast />
      <PageHeader
        titulo={p ? "Meu perfil na comunidade" : "Entre na comunidade"}
        sub="Conte um pouco do seu negócio. Assim você pode ver o que dizem os negócios parecidos com o seu."
      />
      <Card>
        <form action={salvarMeuPerfil} className="a-form">
          <label className="a-field">
            Como você quer aparecer
            <input name="apelido" required minLength={2} maxLength={40} defaultValue={p?.apelido ?? ""} placeholder="Ex.: Ana da Loja Flor" />
            <span className="a-hint">É o nome que aparece nos seus tópicos e comentários.</span>
          </label>
          <label className="a-field">
            Nome do negócio (opcional, não aparece para ninguém)
            <input name="nomeNegocio" maxLength={120} defaultValue={p?.nomeNegocio ?? ""} />
          </label>
          <div className="a-grid c2">
            <label className="a-field">
              Ramo
              <select name="ramo" required defaultValue={p?.ramo ?? ""}>
                <option value="" disabled>
                  Escolha…
                </option>
                {Object.entries(RAMOS).map(([v, l]) => (
                  <option key={v} value={v}>
                    {l}
                  </option>
                ))}
              </select>
            </label>
            <label className="a-field">
              Há quanto tempo o negócio existe
              <select name="tempoMercado" required defaultValue={p?.tempoMercado ?? ""}>
                <option value="" disabled>
                  Escolha…
                </option>
                {Object.entries(TEMPO_MERCADO).map(([v, l]) => (
                  <option key={v} value={v}>
                    {l}
                  </option>
                ))}
              </select>
            </label>
            <label className="a-field">
              Faturamento médio
              <select name="faturamento" required defaultValue={p?.faturamento ?? ""}>
                <option value="" disabled>
                  Escolha…
                </option>
                {Object.entries(FATURAMENTO).map(([v, l]) => (
                  <option key={v} value={v}>
                    {l}
                  </option>
                ))}
              </select>
              <span className="a-hint">Só em faixas, e nunca aparece ao lado do seu nome.</span>
            </label>
            <label className="a-field">
              Estado (opcional)
              <select name="uf" defaultValue={p?.uf ?? ""}>
                <option value="">—</option>
                {UFS.map((uf) => (
                  <option key={uf} value={uf}>
                    {uf}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
            <legend className="a-label" style={{ marginBottom: 8 }}>
              Onde você vende
            </legend>
            <div className="a-grid c2" style={{ gap: 4 }}>
              {Object.entries(CANAIS).map(([v, l]) => (
                <label key={v} style={opcao}>
                  <input type="checkbox" name="canais" value={v} defaultChecked={p?.canais.includes(v)} style={{ width: 20, height: 20 }} /> {l}
                </label>
              ))}
            </div>
          </fieldset>
          <label className="a-msg info" style={{ ...opcao, alignItems: "flex-start" }}>
            <input type="checkbox" name="consentimento" value="sim" required defaultChecked={!!p} style={{ width: 20, height: 20, flex: "none", marginTop: 2 }} />
            <span>
              Entendi que essas informações são usadas só para agrupar os resultados (ex.: “lojas de moda com 3 a 5 anos”). Ninguém vê como eu
              votei, e um recorte só mostra números quando tem pelo menos 5 respostas.
            </span>
          </label>
          <div>
            <SubmitButton pendente="Salvando…">{p ? "Salvar perfil" : "Entrar na comunidade"}</SubmitButton>
          </div>
        </form>
      </Card>
    </>
  );
}
