import Link from "next/link";
import { getOrm } from "@/db";
import { SubmitButton } from "@/components/area/SubmitButton";
import { Toast } from "@/components/area/Toast";
import { Card, EmptyState, PageHeader, StatusPill } from "@/components/area/ui";
import { formatDate } from "@/lib/format";
import { RAMOS } from "@/lib/comunidade-tags";
import { getPerfil, listMeusTopicos } from "@/server/dal-comunidade";
import { requireFerramenta } from "@/server/session";
import { publicarTopico } from "../actions";

const STATUS = {
  pendente: { tone: "wait", label: "Em análise" },
  publicado: { tone: "ok", label: "Publicado" },
  recusado: { tone: "late", label: "Não aprovado" },
  arquivado: { tone: "off", label: "Arquivado" },
} as const;

const radio = { display: "flex", gap: 8, alignItems: "center", minHeight: 44 } as const;

export default async function NovoTopicoPage() {
  const actor = await requireFerramenta("comunidade");
  const db = getOrm();
  const [perfil, meus] = await Promise.all([getPerfil(db, actor), listMeusTopicos(db, actor)]);
  const admin = actor.papel === "admin";

  return (
    <>
      <Toast />
      <PageHeader
        titulo="Publicar na comunidade"
        sub={
          admin
            ? "Como admin, sua publicação vai direto ao ar."
            : "Conte o que está acontecendo no seu negócio ou pergunte para quem é do ramo. A equipe Ace revisa antes de publicar."
        }
      />

      {!perfil && !admin ? (
        <Card>
          <EmptyState>
            Antes de publicar, <Link href="/comunidade/perfil">complete seu perfil</Link>.
          </EmptyState>
        </Card>
      ) : (
        <Card>
          <form action={publicarTopico} className="a-form c-novo">
            <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
              <legend className="a-label" style={{ marginBottom: 8 }}>
                O que você quer publicar?
              </legend>
              <label style={radio}>
                <input type="radio" name="tipo" value="relato" defaultChecked style={{ width: 20, height: 20 }} />
                <span>
                  <strong>Relato</strong> — “Regata está bombando na minha loja”. Os outros dizem se na deles também.
                </span>
              </label>
              <label style={radio}>
                <input type="radio" name="tipo" value="enquete" style={{ width: 20, height: 20 }} />
                <span>
                  <strong>Enquete</strong> — uma pergunta com opções para o pessoal escolher.
                </span>
              </label>
            </fieldset>
            <label className="a-field">
              Em uma frase
              <input name="titulo" required minLength={8} maxLength={160} placeholder="Ex.: Blusinhas de carnaval estão saindo muito por aqui" />
            </label>
            <label className="a-field">
              Detalhes (opcional)
              <textarea name="texto" maxLength={3000} placeholder="Desde quando? Em qual canal? Por que você acha que está funcionando (ou não)?" />
            </label>
            <label className="a-field">
              Fala de qual ramo?
              <select name="ramo" defaultValue={perfil?.ramo ?? ""}>
                <option value="">Todos os ramos</option>
                {Object.entries(RAMOS).map(([v, l]) => (
                  <option key={v} value={v}>
                    {l}
                  </option>
                ))}
              </select>
            </label>
            <fieldset className="c-opcoes" style={{ border: 0, padding: 0, margin: 0 }}>
              <legend className="a-label" style={{ marginBottom: 8 }}>
                Opções da enquete (de 2 a 6)
              </legend>
              <div className="a-grid c2" style={{ gap: 8 }}>
                {[0, 1, 2, 3, 4, 5].map((i) => (
                  <label key={i} className="a-field">
                    <span className="sr-only">Opção {i + 1}</span>
                    <input name="opcoes" maxLength={80} placeholder={`Opção ${i + 1}${i > 1 ? " (opcional)" : ""}`} />
                  </label>
                ))}
              </div>
            </fieldset>
            <div>
              <SubmitButton pendente="Enviando…">{admin ? "Publicar" : "Enviar para aprovação"}</SubmitButton>
            </div>
          </form>
        </Card>
      )}

      <Card>
        <div className="a-stack">
          <h2>Minhas publicações</h2>
          {meus.length === 0 ? (
            <EmptyState>Você ainda não publicou nada.</EmptyState>
          ) : (
            <ul className="a-list">
              {meus.map((t) => (
                <li key={t.id} className="a-item">
                  <div>
                    <Link href={`/comunidade/${t.id}`}>
                      <strong>{t.titulo}</strong>
                    </Link>
                    <p className="a-hint">
                      {t.tipo === "enquete" ? "Enquete" : "Relato"} · enviado em {formatDate(t.criadoEm)} · {t.votos}{" "}
                      {t.votos === 1 ? "voto" : "votos"}
                    </p>
                    {t.status === "recusado" && t.motivoRecusa && <p className="a-hint">Motivo: {t.motivoRecusa}</p>}
                  </div>
                  <StatusPill tone={STATUS[t.status].tone}>{STATUS[t.status].label}</StatusPill>
                </li>
              ))}
            </ul>
          )}
        </div>
      </Card>
    </>
  );
}
