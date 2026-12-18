import { getOrm } from "@/db";
import { SubmitButton } from "@/components/area/SubmitButton";
import { Toast } from "@/components/area/Toast";
import { Card, EmptyState, PageHeader } from "@/components/area/ui";
import { redeSocialEnum } from "@/db/schema";
import { formatDate, formatNumero } from "@/lib/format";
import { REDE_LABEL } from "@/lib/insights";
import { listPerfis, listSeguidores, MAX_PERFIS } from "@/server/dal-insights";
import { requireFerramenta } from "@/server/session";
import { apagarMeuPerfil, atualizarSeguidores, criarMeuPerfil } from "../actions";

export default async function PerfisPage() {
  const actor = await requireFerramenta("insights");
  const db = getOrm();
  const perfis = await listPerfis(db, actor);
  const historicos = await Promise.all(perfis.map((p) => listSeguidores(db, actor, p.id)));

  return (
    <>
      <Toast />
      <PageHeader titulo="Minhas redes" sub="Cadastre cada perfil que você quer acompanhar e, de vez em quando, atualize o número de seguidores." />

      {perfis.length === 0 ? (
        <EmptyState>Nenhuma rede ainda. Adicione a primeira abaixo ✦</EmptyState>
      ) : (
        <div className="a-grid c2">
          {perfis.map((p, i) => {
            const h = historicos[i];
            const ultimo = h.at(-1);
            const primeiro = h[0];
            return (
              <Card key={p.id}>
                <div className="a-stack">
                  <div>
                    <p className="a-label">{REDE_LABEL[p.rede]}</p>
                    <h2 style={{ margin: 0 }}>{p.arroba}</h2>
                  </div>
                  {ultimo ? (
                    <p className="a-muted">
                      {formatNumero(ultimo.seguidores)} seguidores em {formatDate(ultimo.data)}
                      {primeiro && primeiro.data !== ultimo.data && (
                        <>
                          {" "}
                          ({ultimo.seguidores - primeiro.seguidores >= 0 ? "+" : ""}
                          {formatNumero(ultimo.seguidores - primeiro.seguidores)} desde {formatDate(primeiro.data)})
                        </>
                      )}
                    </p>
                  ) : (
                    <p className="a-hint">Sem número de seguidores ainda.</p>
                  )}
                  <form action={atualizarSeguidores} className="a-form inline">
                    <input type="hidden" name="perfilId" value={p.id} />
                    <label className="a-field">
                      Seguidores hoje
                      <input name="seguidores" inputMode="numeric" pattern="[0-9.]*" required />
                    </label>
                    <SubmitButton className="a-btn sm" pendente="Salvando…">
                      Atualizar
                    </SubmitButton>
                  </form>
                  <details className="a-det">
                    <summary>Remover esta rede</summary>
                    <form action={apagarMeuPerfil} className="a-stack">
                      <input type="hidden" name="perfilId" value={p.id} />
                      <p className="a-hint">Isso apaga também todos os posts registrados nela.</p>
                      <div>
                        <SubmitButton className="a-btn danger sm" pendente="Removendo…">
                          Remover {p.arroba}
                        </SubmitButton>
                      </div>
                    </form>
                  </details>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {perfis.length < MAX_PERFIS && (
        <Card>
          <form action={criarMeuPerfil} className="a-form">
            <h2>Adicionar rede</h2>
            <div className="a-grid c3">
              <label className="a-field">
                Rede
                <select name="rede" required defaultValue="instagram">
                  {redeSocialEnum.enumValues.map((r) => (
                    <option key={r} value={r}>
                      {REDE_LABEL[r]}
                    </option>
                  ))}
                </select>
              </label>
              <label className="a-field">
                @ do perfil
                <input name="arroba" required minLength={2} maxLength={60} placeholder="@seunegocio" />
              </label>
              <label className="a-field">
                Seguidores hoje (opcional)
                <input name="seguidores" inputMode="numeric" pattern="[0-9.]*" />
              </label>
            </div>
            <div>
              <SubmitButton pendente="Adicionando…">Adicionar rede</SubmitButton>
            </div>
          </form>
        </Card>
      )}
    </>
  );
}
