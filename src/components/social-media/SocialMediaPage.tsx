import { whatsappLink, faqs, plans } from "@/lib/data";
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
  { glyph: "♠", title: "Instagram e Facebook", desc: "Feed, stories e reels com estratégia por trás, todo mês." },
  { glyph: "♥", title: "Google Meu Negócio", desc: "Perfil completo, avaliações e posts pra aparecer na busca." },
  { glyph: "♦", title: "WhatsApp Business", desc: "Catálogo, respostas rápidas e organização pro atendimento." },
  { glyph: "♣", title: "Tráfego pago", desc: "Anúncios gerenciados pra trazer gente de verdade até você." },
];

const isRed = (g: Suit) => g === "♥" || g === "♦";

export function SocialMediaPage() {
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
                Presença nas redes que gera <em>resultado</em> de verdade.
              </h1>
              <p className={s.heroSub}>
                Gestão de Instagram, Facebook, Google Meu Negócio e WhatsApp Business com estratégia
                por trás — não só post bonito.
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
            <h2 className={`${s.serif} ${s.h2}`}>Sua presença, cuidada todo mês.</h2>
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
            <span className={`${s.tag} ${s.tagDark}`}>planos de social media</span>
            <h2 className={`${s.serif} ${s.h2} ${s.h2Center}`}>Escolha o plano do momento do seu negócio.</h2>
          </FadeUp>
          <PricingCards plans={plans} ctaLabel="Quero esse plano" />
          <PricingFootNote>
            Esses planos são só pra gestão de redes. Precisa de site, identidade visual ou fotografia
            sem entrar num plano mensal? Também dá — é só contratar à parte.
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
          <OpcaoCFaq items={faqs} />
        </div>
      </section>

      <Wave from={NOITE} to={NEVOA} d="M0 120V60C240 0 500 0 740 40C980 80 1220 70 1440 20V120Z" />

      <SiteFinalCta />
    </MotionRoot>
  );
}
