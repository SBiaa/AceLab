import Link from "next/link";
import { notFound } from "next/navigation";
import { getOrm } from "@/db";
import { SubmitButton } from "@/components/area/SubmitButton";
import { Toast } from "@/components/area/Toast";
import { Card, EmptyState, ProgressBar, StatusPill } from "@/components/area/ui";
import { formatDate } from "@/lib/format";
import { CANAIS, ehCanal, ehRamo, FATURAMENTO, MIN_AMOSTRA, nomeRamo, POSICAO, RAMOS, TEMPO_MERCADO } from "@/lib/comunidade-tags";
import type { FaixaFaturamento, TempoMercado, VotoPosicao } from "@/db/schema";
import { getPerfil, getTopico, listComentarios, resultadoTopico, type FiltroResultado } from "@/server/dal-comunidade";
import { requireFerramenta } from "@/server/session";
import { apagarMeuComentario, comentarTopico, votarTopico } from "../actions";

type Busca = { recorte?: string; ramo?: string; tempo?: string; faturamento?: string; canal?: string };

const STATUS = {
  pendente: { tone: "wait", label: "Aguardando aprovação" },
  recusado: { tone: "late", label: "Não aprovado" },
  arquivado: { tone: "off", label: "Arquivado" },
} as const;

const radio = { display: "flex", gap: 10, alignItems: "center", minHeight: 44 } as const;

export default async function TopicoPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Busca> }) {
  const actor = await requireFerramenta("comunidade");
  const [{ id }, busca] = await Promise.all([params, searchParams]);
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const db = getOrm();
  const t = await getTopico(db, actor, id);
  if (!t) notFound();

  const filtro: FiltroResultado = {
    parecidos: busca.recorte === "parecidos",
    ramo: busca.ramo && ehRamo(busca.ramo) ? busca.ramo : null,
    tempo: busca.tempo && busca.tempo in TEMPO_MERCADO ? (busca.tempo as TempoMercado) : null,
    faturamento: busca.faturamento && busca.faturamento in FATURAMENTO ? (busca.faturamento as FaixaFaturamento) : null,
    canal: busca.canal && ehCanal(busca.canal) ? busca.canal : null,
  };
  const [perfil, resultado, comentarios] = await Promise.all([
    getPerfil(db, actor),
    resultadoTopico(db, actor, id, filtro),
    listComentarios(db, actor, id),
  ]);
  const publicado = t.status === "publicado";
  const podeParticipar = !!perfil || actor.papel === "admin";
  const filtrado = !!(filtro.parecidos || filtro.ramo || filtro.tempo || filtro.faturamento || filtro.canal);

  const linhas =
    t.tipo === "enquete"
      ? t.opcoes.map((o) => ({ chave: o.id, label: o.texto }))
      : (Object.keys(POSICAO) as VotoPosicao[]).map((p) => ({ chave: p, label: POSICAO[p] }));
  const meuVoto = t.meuVoto ? (t.tipo === "enquete" ? t.meuVoto.opcaoId : t.meuVoto.posicao) : null;

  return (
    <>
      <Toast />
      <p>
        <Link href="/comunidade">← Voltar ao termômetro</Link>
      </p>

      <Card>
        <div className="a-stack">
          <div className="a-row">
            <span className="a-label">
              {t.tipo === "enquete" ? "Enquete" : "Relato"}
              {t.ramo ? ` · ${nomeRamo(t.ramo)}` : " · Todos os ramos"}
            </span>
            {t.status !== "publicado" && <StatusPill tone={STATUS[t.status].tone}>{STATUS[t.status].label}</StatusPill>}
          </div>
          <h1 style={{ margin: 0 }}>{t.titulo}</h1>
          <p className="a-hint">
            {t.autor}
            {t.autorRamo ? ` · ${nomeRamo(t.autorRamo)}` : ""} · {formatDate(t.publicadoEm ?? t.criadoEm)}
          </p>
          {t.texto && <p style={{ whiteSpace: "pre-wrap" }}>{t.texto}</p>}
          {t.status === "recusado" && t.motivoRecusa && <p className="a-msg err">Motivo: {t.motivoRecusa}</p>}
          {t.status === "pendente" && <p className="a-msg wait">Só você e a equipe Ace veem este tópico até ele ser aprovado.</p>}
        </div>
      </Card>

      {publicado && (
        <Card soft>
          <h2>{t.tipo === "enquete" ? "Qual é a sua?" : "E no seu negócio?"}</h2>
          {podeParticipar ? (
            <form action={votarTopico} className="a-form" style={{ marginTop: 8 }}>
              <input type="hidden" name="topico" value={t.id} />
              <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
                <legend className="sr-only">Seu voto</legend>
                {linhas.map((l) => (
                  <label key={l.chave} style={radio}>
                    <input
                      type="radio"
                      name={t.tipo === "enquete" ? "opcao" : "posicao"}
                      value={l.chave}
                      defaultChecked={meuVoto === l.chave}
                      required
                      style={{ width: 20, height: 20 }}
                    />
                    {l.label}
                  </label>
                ))}
              </fieldset>
              <div>
                <SubmitButton pendente="Votando…">{meuVoto ? "Trocar meu voto" : "Votar"}</SubmitButton>
              </div>
            </form>
          ) : (
            <p className="a-msg info" style={{ marginTop: 8 }}>
              <Link href="/comunidade/perfil">Complete seu perfil</Link> para votar.
            </p>
          )}
        </Card>
      )}

      {resultado && (
        <Card>
          <div className="a-stack">
            <div className="a-row">
              <h2>Resultado</h2>
              <span className="a-hint">
                {resultado.totalGeral} {resultado.totalGeral === 1 ? "voto" : "votos"} no total
              </span>
            </div>

            <nav className="a-chips" aria-label="Recorte do resultado">
              <Link className="a-chip" href={`/comunidade/${t.id}`} aria-current={!filtrado ? "true" : undefined}>
                Todos
              </Link>
              {perfil && (
                <Link className="a-chip" href={`/comunidade/${t.id}?recorte=parecidos`} aria-current={filtro.parecidos ? "true" : undefined}>
                  Parecidos comigo
                </Link>
              )}
            </nav>
            <details className="a-det" open={filtrado && !filtro.parecidos}>
              <summary>Filtrar por tipo de negócio</summary>
              <form method="get" className="a-form inline" style={{ marginTop: 10 }}>
                <label className="a-field">
                  Ramo
                  <select name="ramo" defaultValue={filtro.ramo ?? ""}>
                    <option value="">Todos</option>
                    {Object.entries(RAMOS).map(([v, l]) => (
                      <option key={v} value={v}>
                        {l}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="a-field">
                  Tempo de mercado
                  <select name="tempo" defaultValue={filtro.tempo ?? ""}>
                    <option value="">Qualquer</option>
                    {Object.entries(TEMPO_MERCADO).map(([v, l]) => (
                      <option key={v} value={v}>
                        {l}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="a-field">
                  Faturamento
                  <select name="faturamento" defaultValue={filtro.faturamento ?? ""}>
                    <option value="">Qualquer</option>
                    {Object.entries(FATURAMENTO)
                      .filter(([v]) => v !== "prefiro_nao")
                      .map(([v, l]) => (
                        <option key={v} value={v}>
                          {l}
                        </option>
                      ))}
                  </select>
                </label>
                <label className="a-field">
                  Canal
                  <select name="canal" defaultValue={filtro.canal ?? ""}>
                    <option value="">Qualquer</option>
                    {Object.entries(CANAIS).map(([v, l]) => (
                      <option key={v} value={v}>
                        {l}
                      </option>
                    ))}
                  </select>
                </label>
                <button className="a-btn sm" type="submit">
                  Ver recorte
                </button>
              </form>
            </details>

            {filtrado && (
              <p className="a-hint">
                Recorte:{" "}
                {[
                  resultado.aplicado.ramo && nomeRamo(resultado.aplicado.ramo),
                  resultado.aplicado.tempo && TEMPO_MERCADO[resultado.aplicado.tempo],
                  resultado.aplicado.faturamento && FATURAMENTO[resultado.aplicado.faturamento],
                  resultado.aplicado.canal && ehCanal(resultado.aplicado.canal) && CANAIS[resultado.aplicado.canal],
                ]
                  .filter(Boolean)
                  .join(" · ")}{" "}
                — {resultado.total} {resultado.total === 1 ? "voto" : "votos"}
              </p>
            )}

            {resultado.suficiente ? (
              <ul className="a-list">
                {linhas.map((l) => {
                  const n = resultado.contagens[l.chave] ?? 0;
                  const pct = Math.round((n / resultado.total) * 100);
                  return (
                    <li key={l.chave} className="a-stack" style={{ gap: 6 }}>
                      <div className="a-row">
                        <span>
                          {l.label}
                          {meuVoto === l.chave && <span className="a-hint"> · seu voto</span>}
                        </span>
                        <strong>{pct}%</strong>
                      </div>
                      <ProgressBar value={n} max={resultado.total} label={`${l.label}: ${pct}%`} />
                    </li>
                  );
                })}
              </ul>
            ) : (
              <EmptyState>
                {resultado.total === 0 ? "Ainda sem votos" : "Ainda poucas respostas"}
                {filtrado ? " neste recorte" : ""}. Os números aparecem a partir de {MIN_AMOSTRA} votos, para ninguém ser identificado.
              </EmptyState>
            )}
          </div>
        </Card>
      )}

      {publicado && (
        <Card>
          <div className="a-stack">
            <h2>Conversa ({comentarios.filter((c) => c.status === "publicado").length})</h2>
            {comentarios.length === 0 ? (
              <EmptyState>Ninguém comentou ainda. Conta como está aí: funciona, não funciona, por quê?</EmptyState>
            ) : (
              <ul className="a-list">
                {comentarios.map((c) => (
                  <li key={c.id} className="a-item" style={{ display: "block", opacity: c.status === "oculto" ? 0.6 : 1 }}>
                    <div className="a-row">
                      <span className="a-hint">
                        <strong>{c.autor}</strong>
                        {c.autorRamo ? ` · ${nomeRamo(c.autorRamo)}` : ""} · {formatDate(c.criadoEm)}
                        {c.status === "oculto" ? " · oculto" : ""}
                      </span>
                      {(c.meu || actor.papel === "admin") && (
                        <form action={apagarMeuComentario}>
                          <input type="hidden" name="topico" value={t.id} />
                          <input type="hidden" name="comentario" value={c.id} />
                          <button type="submit" className="a-btn ghost sm">
                            Apagar
                          </button>
                        </form>
                      )}
                    </div>
                    <p style={{ whiteSpace: "pre-wrap", marginTop: 4 }}>{c.texto}</p>
                  </li>
                ))}
              </ul>
            )}
            {podeParticipar ? (
              <form action={comentarTopico} className="a-form">
                <input type="hidden" name="topico" value={t.id} />
                <label className="a-field">
                  Seu comentário
                  <textarea name="texto" required minLength={3} maxLength={2000} placeholder="Ex.: Na minha não tá, acho que é porque meu público é mais velho…" />
                </label>
                <div>
                  <SubmitButton pendente="Enviando…">Comentar</SubmitButton>
                </div>
              </form>
            ) : (
              <p className="a-msg info">
                <Link href="/comunidade/perfil">Complete seu perfil</Link> para comentar.
              </p>
            )}
          </div>
        </Card>
      )}
    </>
  );
}
