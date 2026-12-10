import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getOrm } from "@/db";
import { fraunces, poppins } from "@/lib/fonts";
import { formatDate } from "@/lib/format";
import { tempoDeLeitura, textoPuro } from "@/lib/markdown";
import { getArtigoPublicado } from "@/server/dal-blog";
import { Markdown } from "@/components/blog/Markdown";
import { FadeUp, MotionRoot } from "@/components/home/ScrollFx";
import { SiteFinalCta, SiteNav } from "@/components/home/SiteChrome";
import s from "@/components/home/OficialHome.module.css";
import b from "@/components/blog/Blog.module.css";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const a = await getArtigoPublicado(getOrm(), slug);
  if (!a) return {};
  const descricao = a.resumo ?? textoPuro(a.conteudo).slice(0, 160);
  return {
    title: `${a.titulo} — Blog da Ace`,
    description: descricao,
    alternates: { canonical: `/blog/${a.slug}` },
    openGraph: {
      type: "article",
      title: a.titulo,
      description: descricao,
      publishedTime: a.publicadoEm?.toISOString(),
      images: a.capaUrl ? [a.capaUrl] : undefined,
    },
  };
}

export default async function ArtigoPage({ params }: Props) {
  const { slug } = await params;
  const a = await getArtigoPublicado(getOrm(), slug);
  if (!a) notFound();

  return (
    <MotionRoot className={`${fraunces.variable} ${poppins.variable} ${s.page}`}>
      <header className={s.hero}>
        <div className={s.wrap}>
          <SiteNav />
          <FadeUp y={28} className={b.artigoTopo}>
            <Link href="/blog" className={b.voltar}>
              ← Todos os artigos
            </Link>
            <h1 className={`${s.serif} ${b.artigoTitulo}`}>{a.titulo}</h1>
            <div className={b.artigoMeta}>
              {formatDate(a.publicadoEm)} · {tempoDeLeitura(a.conteudo)} min de leitura
            </div>
          </FadeUp>
          {a.capaUrl && (
            // eslint-disable-next-line @next/next/no-img-element -- capas vêm do Blob ou de links colados
            <img src={a.capaUrl} alt="" className={b.artigoCapa} />
          )}
        </div>
      </header>

      <article className={s.wrap}>
        <div className={`${b.artigoCorpo} ${b.corpo}`}>
          <Markdown fonte={a.conteudo} />
        </div>
      </article>

      <SiteFinalCta
        title={
          <>
            Quer isso funcionando no <em>seu negócio?</em>
          </>
        }
      />
    </MotionRoot>
  );
}
