import type { Metadata } from "next";
import Link from "next/link";
import { getOrm } from "@/db";
import { fraunces, poppins } from "@/lib/fonts";
import { formatDate } from "@/lib/format";
import { tempoDeLeitura, textoPuro } from "@/lib/markdown";
import { listarArtigosPublicados } from "@/server/dal-blog";
import { Item, MotionRoot, Stagger } from "@/components/home/ScrollFx";
import { HeroIn } from "@/components/ui/HeroIn";
import { SiteFinalCta, SiteNav, Star } from "@/components/home/SiteChrome";
import s from "@/components/home/OficialHome.module.css";
import b from "@/components/blog/Blog.module.css";

// Sempre lê o banco na hora: artigo publicado no painel aparece na mesma hora.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Blog — Ace",
  description: "Dicas práticas de marketing, redes sociais, Google e vendas para pequenos negócios.",
};

function resumoDe(a: { resumo: string | null; conteudo: string }) {
  if (a.resumo) return a.resumo;
  const t = textoPuro(a.conteudo);
  return t.length > 160 ? `${t.slice(0, 157).trimEnd()}…` : t;
}

export default async function BlogPage() {
  const lista = await listarArtigosPublicados(getOrm());

  return (
    <MotionRoot className={`${fraunces.variable} ${poppins.variable} ${s.page}`}>
      <header className={`${s.hero} ${b.topo}`}>
        <Star className={`${s.spin} ${s.heroStar}`} />
        <div className={s.wrap}>
          <SiteNav />
          <HeroIn className={b.artigoTopo} style={{ maxWidth: "none" }}>
            <span className={`${s.tag} ${s.tagDark}`}>blog da ace</span>
            <h1 className={`${s.serif} ${b.titulo}`}>
              Jogadas pra o seu negócio <em>crescer.</em>
            </h1>
            <p className={b.sub}>Dicas práticas de marketing, redes sociais, Google e vendas, sem enrolação.</p>
          </HeroIn>
        </div>
      </header>

      <section className={s.wrap}>
        {lista.length === 0 ? (
          <p className={b.vazio}>Os primeiros artigos estão saindo do forno. Volte em breve ✦</p>
        ) : (
          <Stagger className={b.grade} stagger={0.06}>
            {lista.map((a) => (
              <Item key={a.id}>
                <Link href={`/blog/${a.slug}`} className={b.card}>
                  {a.capaUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element -- capas vêm do Blob ou de links colados
                    <img src={a.capaUrl} alt="" className={b.capa} loading="lazy" />
                  ) : (
                    <div className={b.capaVazia}>
                      <Star />
                    </div>
                  )}
                  <div className={b.cardCorpo}>
                    <h2 className={`${s.serif} ${b.cardTitulo}`}>{a.titulo}</h2>
                    <p className={b.cardResumo}>{resumoDe(a)}</p>
                    <span className={b.meta}>
                      {formatDate(a.publicadoEm)} · {tempoDeLeitura(a.conteudo)} min de leitura
                    </span>
                  </div>
                </Link>
              </Item>
            ))}
          </Stagger>
        )}
      </section>

      <SiteFinalCta />
    </MotionRoot>
  );
}
