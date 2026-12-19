import Link from "next/link";
import { getOrm } from "@/db";
import { Toast } from "@/components/area/Toast";
import { Card, EmptyState, PageHeader } from "@/components/area/ui";
import { formatDate } from "@/lib/format";
import { ehRamo, nomeRamo, RAMOS } from "@/lib/comunidade-tags";
import { getPerfil, listTopicos, POR_PAGINA } from "@/server/dal-comunidade";
import { requireFerramenta } from "@/server/session";

type Busca = { ramo?: string; tipo?: string; pagina?: string };

function href(atual: Busca, muda: Partial<Busca>) {
  const q = new URLSearchParams();
  const m = { ...atual, pagina: undefined, ...muda };
  for (const [k, v] of Object.entries(m)) if (v) q.set(k, v);
  const s = q.toString();
  return `/comunidade${s ? `?${s}` : ""}`;
}

export default async function ComunidadePage({ searchParams }: { searchParams: Promise<Busca> }) {
  const actor = await requireFerramenta("comunidade");
  const busca = await searchParams;
  const db = getOrm();
  const perfil = await getPerfil(db, actor);
  // Sem filtro escolhido, quem tem perfil vê primeiro o próprio ramo.
  const ramo = busca.ramo === "todos" ? null : busca.ramo && ehRamo(busca.ramo) ? busca.ramo : (perfil?.ramo ?? null);
  const tipo = busca.tipo === "enquete" || busca.tipo === "relato" ? busca.tipo : null;
  const pagina = Math.max(1, Number(busca.pagina) || 1);
  const topicos = await listTopicos(db, actor, { ramo, tipo, pagina });
  const atual: Busca = { ramo: ramo ?? "todos", tipo: tipo ?? undefined };

  return (
    <>
      <Toast />
      <PageHeader
        titulo="Termômetro da comunidade"
        sub="O que está funcionando (e o que não está) no dia a dia de quem tem negócio. Vote, concorde, discorde e conte a sua."
      >
        <Link href="/comunidade/novo" className="a-btn">
          Publicar
        </Link>
      </PageHeader>

      {!perfil && actor.papel !== "admin" && (
        <p className="a-msg info">
          Para votar e comentar, <Link href="/comunidade/perfil">complete seu perfil</Link> — leva 1 minuto.
        </p>
      )}

      <Card soft>
        <div className="a-stack" style={{ gap: 10 }}>
          <nav className="a-chips" aria-label="Filtrar por ramo">
            <Link className="a-chip" href={href(atual, { ramo: "todos" })} aria-current={ramo === null ? "true" : undefined}>
              Todos os ramos
            </Link>
            {Object.entries(RAMOS).map(([v, l]) => (
              <Link key={v} className="a-chip" href={href(atual, { ramo: v })} aria-current={ramo === v ? "true" : undefined}>
                {l}
              </Link>
            ))}
          </nav>
          <nav className="a-chips" aria-label="Filtrar por tipo">
            {[
              [undefined, "Tudo"],
              ["enquete", "Enquetes"],
              ["relato", "Relatos"],
            ].map(([v, l]) => (
              <Link key={l} className="a-chip" href={href(atual, { tipo: v })} aria-current={(tipo ?? undefined) === v ? "true" : undefined}>
                {l}
              </Link>
            ))}
          </nav>
        </div>
      </Card>

      <Card>
        {topicos.length === 0 ? (
          <EmptyState>
            Ainda não tem nada por aqui{ramo ? ` em ${nomeRamo(ramo)}` : ""}. <Link href="/comunidade/novo">Que tal começar?</Link>
          </EmptyState>
        ) : (
          <ul className="a-list">
            {topicos.map((t) => (
              <li key={t.id} className="a-item" style={{ display: "block" }}>
                <Link href={`/comunidade/${t.id}`} style={{ textDecoration: "none", color: "inherit", display: "block" }}>
                  <span className="a-label">
                    {t.tipo === "enquete" ? "Enquete" : "Relato"}
                    {t.ramo ? ` · ${nomeRamo(t.ramo)}` : ""}
                  </span>
                  <strong style={{ display: "block", fontSize: "1.05rem", marginTop: 4 }}>{t.titulo}</strong>
                  <p className="a-hint" style={{ marginTop: 4 }}>
                    {t.autor}
                    {t.autorRamo ? ` · ${nomeRamo(t.autorRamo)}` : ""} · {formatDate(t.publicadoEm ?? t.criadoEm)} · {t.votos}{" "}
                    {t.votos === 1 ? "voto" : "votos"} · {t.comentarios} {t.comentarios === 1 ? "comentário" : "comentários"}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        )}
        {(pagina > 1 || topicos.length === POR_PAGINA) && (
          <div className="a-row" style={{ marginTop: 12 }}>
            {pagina > 1 ? (
              <Link className="a-btn ghost sm" href={href(atual, { pagina: String(pagina - 1) })}>
                ← Mais recentes
              </Link>
            ) : (
              <span />
            )}
            {topicos.length === POR_PAGINA && (
              <Link className="a-btn ghost sm" href={href(atual, { pagina: String(pagina + 1) })}>
                Mais antigos →
              </Link>
            )}
          </div>
        )}
      </Card>
    </>
  );
}
