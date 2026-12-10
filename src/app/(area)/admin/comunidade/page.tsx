import Link from "next/link";
import { getOrm } from "@/db";
import { Msg } from "@/components/area/Msg";
import { SubmitButton } from "@/components/area/SubmitButton";
import { Card, EmptyState, StatusPill } from "@/components/area/ui";
import { formatDate } from "@/lib/format";
import { nomeRamo } from "@/lib/comunidade-tags";
import { listComentariosRecentes, listPendentes, listPublicadosAdmin } from "@/server/dal-comunidade";
import { requireAdmin } from "@/server/session";
import { arquivar, moderar, moderarComentarioAdmin } from "../actions-comunidade";

export default async function ComunidadeAdmin({ searchParams }: { searchParams: Promise<{ ok?: string; erro?: string }> }) {
  const actor = await requireAdmin();
  const { ok, erro } = await searchParams;
  const db = getOrm();
  const [pendentes, publicados, comentarios] = await Promise.all([
    listPendentes(db, actor),
    listPublicadosAdmin(db, actor),
    listComentariosRecentes(db, actor),
  ]);

  return (
    <>
      <div className="a-row">
        <h1>Comunidade</h1>
        <Link href="/comunidade/novo" className="a-btn sm">
          Publicar como Ace
        </Link>
      </div>
      <p className="a-muted">
        Tópicos de membros só aparecem depois de aprovados aqui. Comentários vão direto ao ar; oculte o que não for adequado.{" "}
        <Link href="/comunidade">Ver a comunidade</Link>
      </p>
      <Msg ok={ok} erro={erro} />

      <Card>
        <div className="a-stack">
          <h2>Para aprovar ({pendentes.length})</h2>
          {pendentes.length === 0 ? (
            <EmptyState>Nada esperando aprovação.</EmptyState>
          ) : (
            <ul className="a-list">
              {pendentes.map((t) => (
                <li key={t.id} className="a-item" style={{ display: "block" }}>
                  <span className="a-label">
                    {t.tipo === "enquete" ? "Enquete" : "Relato"} · {t.ramo ? nomeRamo(t.ramo) : "Todos os ramos"}
                  </span>
                  <strong style={{ display: "block", marginTop: 4 }}>{t.titulo}</strong>
                  <p className="a-hint">
                    {t.autor}
                    {t.autorRamo ? ` · ${nomeRamo(t.autorRamo)}` : ""} · enviado em {formatDate(t.criadoEm)}
                  </p>
                  {t.texto && (
                    <p className="a-muted" style={{ whiteSpace: "pre-wrap", marginTop: 6 }}>
                      {t.texto}
                    </p>
                  )}
                  {t.opcoes.length > 0 && (
                    <ul style={{ marginTop: 6 }}>
                      {t.opcoes.map((o) => (
                        <li key={o.id}>{o.texto}</li>
                      ))}
                    </ul>
                  )}
                  <div className="a-row" style={{ justifyContent: "flex-start", marginTop: 10 }}>
                    <form action={moderar}>
                      <input type="hidden" name="id" value={t.id} />
                      <input type="hidden" name="decisao" value="aprovar" />
                      <SubmitButton className="a-btn sm" pendente="Publicando…">
                        Aprovar
                      </SubmitButton>
                    </form>
                    <details className="a-det">
                      <summary>Recusar</summary>
                      <form action={moderar} className="a-form" style={{ marginTop: 8 }}>
                        <input type="hidden" name="id" value={t.id} />
                        <input type="hidden" name="decisao" value="recusar" />
                        <label className="a-field">
                          Motivo (o autor vê)
                          <input name="motivo" required minLength={3} maxLength={300} placeholder="Ex.: parece propaganda; fora do tema" />
                        </label>
                        <div>
                          <SubmitButton className="a-btn danger sm" pendente="Recusando…">
                            Recusar tópico
                          </SubmitButton>
                        </div>
                      </form>
                    </details>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </Card>

      <Card>
        <div className="a-stack">
          <h2>Comentários recentes</h2>
          {comentarios.length === 0 ? (
            <EmptyState>Nenhum comentário ainda.</EmptyState>
          ) : (
            <ul className="a-list">
              {comentarios.map((c) => (
                <li key={c.id} className="a-item">
                  <div style={{ opacity: c.status === "oculto" ? 0.6 : 1 }}>
                    <p style={{ whiteSpace: "pre-wrap" }}>{c.texto}</p>
                    <p className="a-hint">
                      {c.apelido ?? "Equipe Ace"} · {formatDate(c.criadoEm)} · em <Link href={`/comunidade/${c.topicoId}`}>{c.topicoTitulo}</Link>
                      {c.status === "oculto" ? " · oculto" : ""}
                    </p>
                  </div>
                  <form action={moderarComentarioAdmin}>
                    <input type="hidden" name="id" value={c.id} />
                    <input type="hidden" name="status" value={c.status === "oculto" ? "publicado" : "oculto"} />
                    <button type="submit" className="a-btn ghost sm">
                      {c.status === "oculto" ? "Mostrar" : "Ocultar"}
                    </button>
                  </form>
                </li>
              ))}
            </ul>
          )}
        </div>
      </Card>

      <Card>
        <div className="a-stack">
          <h2>Publicados</h2>
          {publicados.length === 0 ? (
            <EmptyState>Nenhum tópico publicado ainda.</EmptyState>
          ) : (
            <ul className="a-list">
              {publicados.map((t) => (
                <li key={t.id} className="a-item">
                  <div>
                    <Link href={`/comunidade/${t.id}`}>
                      <strong>{t.titulo}</strong>
                    </Link>
                    <p className="a-hint">
                      {t.autor} · {formatDate(t.publicadoEm ?? t.criadoEm)} · {t.votos} votos · {t.comentarios} comentários
                    </p>
                  </div>
                  <div className="a-row" style={{ gap: 8 }}>
                    {t.status === "arquivado" && <StatusPill tone="off">Arquivado</StatusPill>}
                    <form action={arquivar}>
                      <input type="hidden" name="id" value={t.id} />
                      <input type="hidden" name="arquivar" value={t.status === "arquivado" ? "nao" : "sim"} />
                      <button type="submit" className="a-btn ghost sm">
                        {t.status === "arquivado" ? "Reabrir" : "Arquivar"}
                      </button>
                    </form>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </Card>
    </>
  );
}
