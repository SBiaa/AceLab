import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getOrm, artigos } from "@/db";
import { Card, PageHeader } from "@/components/area/ui";
import { Msg } from "@/components/area/Msg";
import { ArtigoForm } from "@/components/area/ArtigoForm";
import { Markdown } from "@/components/blog/Markdown";
import { requireAdmin } from "@/server/session";
import { atualizarArtigo, excluirArtigo } from "../../actions-blog";
import blog from "@/components/blog/Blog.module.css";

export default async function EditarArtigo({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ok?: string; erro?: string }>;
}) {
  await requireAdmin();
  const { id } = await params;
  const { ok, erro } = await searchParams;
  if (!z.string().uuid().safeParse(id).success) notFound();
  const [artigo] = await getOrm().select().from(artigos).where(eq(artigos.id, id)).limit(1);
  if (!artigo) notFound();
  const noAr = artigo.status === "publicado" && artigo.publicadoEm && artigo.publicadoEm <= new Date();

  return (
    <>
      <PageHeader titulo={artigo.titulo} sub={<Link href="/admin/blog">← voltar para o blog</Link>}>
        {noAr && (
          <Link className="a-btn ghost" href={`/blog/${artigo.slug}`} target="_blank">
            Ver no site ↗
          </Link>
        )}
      </PageHeader>
      <Msg ok={ok} erro={erro} />

      <Card>
        <ArtigoForm action={atualizarArtigo} artigo={artigo} />
      </Card>

      <Card soft>
        <details className="a-det">
          <summary>Pré-visualizar texto (última versão salva)</summary>
          <div className={blog.corpo} style={{ marginTop: 16 }}>
            <Markdown fonte={artigo.conteudo} />
          </div>
        </details>
      </Card>

      <Card soft>
        <form action={excluirArtigo}>
          <input type="hidden" name="id" value={artigo.id} />
          <button className="a-btn danger sm" type="submit">
            Excluir artigo
          </button>
        </form>
      </Card>
    </>
  );
}
