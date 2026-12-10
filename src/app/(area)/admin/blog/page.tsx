import Link from "next/link";
import { desc } from "drizzle-orm";
import { getOrm, artigos } from "@/db";
import { Card, EmptyState, PageHeader, StatusPill } from "@/components/area/ui";
import { Msg } from "@/components/area/Msg";
import { formatDate } from "@/lib/format";
import { requireAdmin } from "@/server/session";

export default async function BlogAdmin({ searchParams }: { searchParams: Promise<{ ok?: string; erro?: string }> }) {
  await requireAdmin();
  const { ok, erro } = await searchParams;
  const lista = await getOrm()
    .select({ id: artigos.id, titulo: artigos.titulo, slug: artigos.slug, status: artigos.status, publicadoEm: artigos.publicadoEm, atualizadoEm: artigos.atualizadoEm })
    .from(artigos)
    .orderBy(desc(artigos.atualizadoEm));
  const agora = new Date();

  return (
    <>
      <PageHeader titulo="Blog" sub="Artigos públicos em acelab.com.br/blog">
        <Link className="a-btn" href="/admin/blog/novo">
          + Novo artigo
        </Link>
      </PageHeader>
      <Msg ok={ok} erro={erro} />

      <Card>
        {lista.length === 0 ? (
          <EmptyState>Nenhum artigo ainda. Escreva o primeiro ✦</EmptyState>
        ) : (
          <ul className="a-list">
            {lista.map((a) => {
              const agendado = a.status === "publicado" && a.publicadoEm && a.publicadoEm > agora;
              return (
                <li key={a.id} className="a-item">
                  <div className="a-row">
                    <div>
                      <Link href={`/admin/blog/${a.id}`}>
                        <strong>{a.titulo}</strong>
                      </Link>
                      <p className="a-hint">
                        /blog/{a.slug} · {a.status === "publicado" && a.publicadoEm ? `${agendado ? "agendado para" : "publicado em"} ${formatDate(a.publicadoEm)}` : `editado em ${formatDate(a.atualizadoEm)}`}
                      </p>
                    </div>
                    <StatusPill tone={a.status === "publicado" ? (agendado ? "info" : "ok") : "wait"}>{agendado ? "agendado" : a.status}</StatusPill>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </>
  );
}
