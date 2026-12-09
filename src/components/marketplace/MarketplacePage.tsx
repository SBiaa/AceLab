import { whatsappLink, marketplaceFaqs, marketplacePlans } from "@/lib/data";
import { fraunces, poppins } from "@/lib/fonts";
import { FadeUp, Item, MotionRoot, Stagger } from "@/components/home/ScrollFx";
import { SiteFinalCta, SiteNav, Star, Wave } from "@/components/home/SiteChrome";
import { OpcaoCFaq } from "@/components/home/OpcaoCFaq";
import { PricingCards, PricingFootNote } from "@/components/home/PricingCards";
import s from "@/components/home/OficialHome.module.css";

const NOITE = "#32045B";
const NEVOA = "#F6F0F9";

type Suit = "♠" | "♥" | "♦" | "♣";

const INCLUIDO: { glyph: Suit; title: string; desc: string }[] = [
  { glyph: "♠", title: "Cadastro de produto", desc: "Fichas completas, fotos e categorias certas pra cada plataforma." },
  { glyph: "♥", title: "Configuração da loja", desc: "Conta, políticas, frete e aparência prontos desde o primeiro dia." },
  { glyph: "♦", title: "Manutenção do catálogo", desc: "Preço, estoque e novidades sempre atualizados, todo mês." },
  { glyph: "♣", title: "Gestão de anúncios", desc: "Promoções e anúncios otimizados dentro da própria plataforma." },
];

const isRed = (g: Suit) => g === "♥" || g === "♦";

export function MarketplacePage() {
  return (
    <MotionRoot className={`${fraunces.variable} ${poppins.variable} ${s.page}`}>
      {/* Abertura */}
      <header className={s.hero}>
        <Star className={`${s.spin} ${s.heroStar}`} />
        <div className={s.wrap}>
          <SiteNav />

          <div className={s.heroRow}>
            <FadeUp className={s.heroCopy} y={32}>
              <h1 className={`${s.serif} ${s.heroTitle}`} style={{ fontSize: "clamp(48px, 6.4vw, 92px)" }}>
                Sua loja no <em>Mercado Livre,</em> Shopee e Nuvemshop.
              </h1>
              <p className={s.heroSub}>
                Cadastro de produto, manutenção do catálogo e anúncios — tudo cuidado pra você focar
                em vender, não em ficar atualizando plataforma.
              </p>
              <div className={s.actions}>
                <a href="#planos" className={`${s.btn} ${s.btnP}`}>
                  Ver planos
                </a>
                <a href={whatsappLink} className={`${s.btn} ${s.btnO}`} target="_blank" rel="noopener noreferrer">
                  Falar no WhatsApp
                </a>
              </div>
            </FadeUp>
          </div>
        </div>
      </header>

      <Wave from={NEVOA} to={NOITE} d="M0 120V70C220 10 460 10 720 50C980 90 1200 90 1440 30V120Z" />

      {/* O que está incluso */}
      <section className={s.dark}>
        <div className={s.wrap}>
          <FadeUp>
            <span className={`${s.tag} ${s.tagPink}`}>o que está incluso</span>
            <h2 className={`${s.serif} ${s.h2}`}>Cuidamos de tudo, loja por loja.</h2>
          </FadeUp>
          <Stagger className={s.rows} stagger={0.08}>
            {INCLUIDO.map((it) => (
              <Item key={it.title} kind="left" className={s.rowItem}>
                <div className={s.row}>
                  <span className={`${s.serif} ${s.gl} ${isRed(it.glyph) ? s.glRed : s.glWhite}`} aria-hidden="true">
                    {it.glyph}
                  </span>
                  <span className={`${s.serif} ${s.rowTitle}`}>{it.title}</span>
                  <span className={s.rowDesc}>{it.desc}</span>
                </div>
              </Item>
            ))}
          </Stagger>
        </div>
      </section>

      <Wave from={NOITE} to={NEVOA} d="M0 120V40C240 100 480 110 720 70C960 30 1200 20 1440 70V120Z" />

      {/* Planos */}
      <section id="planos" className={s.light}>
        <div className={s.wrap}>
          <FadeUp className={s.center}>
            <span className={`${s.tag} ${s.tagDark}`}>loja nos marketplaces</span>
            <h2 className={`${s.serif} ${s.h2} ${s.h2Center}`}>Cadastro, manutenção e anúncios.</h2>
            <p className={s.leadCenter}>
              Escolha quantas plataformas você quer tocar. O valor de implantação é cobrado uma vez;
              a mensalidade cobre a manutenção e os anúncios.
            </p>
          </FadeUp>
          <PricingCards plans={marketplacePlans} ctaLabel="Quero essa loja" />
          <PricingFootNote>
            A verba investida em anúncios dentro de cada plataforma é paga direto pra ela, à parte da
            mensalidade. Implantação é cobrada uma única vez, por loja.
          </PricingFootNote>
        </div>
      </section>

      <Wave from={NEVOA} to={NOITE} d="M0 120V80C200 20 460 30 720 60C1000 90 1220 60 1440 10V120Z" />

      {/* FAQ */}
      <section className={s.dark}>
        <div className={s.wrap}>
          <FadeUp className={s.center}>
            <span className={`${s.tag} ${s.tagPink}`}>perguntas frequentes</span>
            <h2 className={`${s.serif} ${s.h2Sm} ${s.h2Center}`}>Antes de começar.</h2>
          </FadeUp>
          <OpcaoCFaq items={marketplaceFaqs} />
        </div>
      </section>

      <Wave from={NOITE} to={NEVOA} d="M0 120V60C240 0 500 0 740 40C980 80 1220 70 1440 20V120Z" />

      <SiteFinalCta
        title={
          <>
            Pronto pra vender nos <em>marketplaces?</em>
          </>
        }
        subtitle="O primeiro passo é uma conversa. Sem compromisso, sem enrolação."
      />
    </MotionRoot>
  );
}
