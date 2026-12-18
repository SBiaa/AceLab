import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { vitrineSans, vitrineSerif } from "@/lib/fonts";
import {
  BIA_FOTO, CONTATO, DEPOIMENTOS, DUVIDAS, FAIXA, NOTAS, PASSOS, PLANOS, SERVICES, WORKS, ZAP_GERAL, zap, type Work,
} from "./content";
import { Icon, Star, Whats } from "./icons";
import { FloatingWhats, MobileMenu, ServicesGrid } from "./Interactive";
import { ServiceArt } from "./ServiceArt";
import { Showcase } from "./Showcase";
import s from "./Vitrine.module.css";

const NAV = [
  { label: "Serviços", href: "#servicos" },
  { label: "Trabalhos", href: "#trabalhos" },
  { label: "Como funciona", href: "#como" },
  { label: "Planos", href: "#planos" },
  { label: "Dúvidas", href: "#duvidas" },
  { label: "Área do cliente", href: "/entrar" },
];

const MENU = [
  ...NAV,
  { label: "Planos de social media", href: "/social-media" },
  { label: "Marketplaces", href: "/marketplace" },
  { label: "Blog", href: "/blog" },
];

const external = { target: "_blank", rel: "noopener noreferrer" } as const;

function Em({ children, rosa }: { children: ReactNode; rosa?: boolean }) {
  return <span className={`${s.serif} ${rosa ? s.emRosa : s.em}`}>{children}</span>;
}

function Hero() {
  return (
    <header id="topo" className={s.hero}>
      <Star size={560} color="#EADCF5" className={s.bigStar} />
      <div className={s.wrap}>
        <nav className={s.nav} aria-label="Principal">
          <Link href="/" aria-label="Ace, página inicial">
            <Image src="/images/opcao-c/logo-ace.png" alt="Ace" width={70} height={36} className={s.logo} loading="eager" />
          </Link>
          <div className={s.navPill}>
            {NAV.map((l) => (
              <a key={l.href} href={l.href}>
                {l.label}
              </a>
            ))}
            <a href={ZAP_GERAL} className={s.navZap} {...external}>
              <Whats size={18} color="#fff" />
              WhatsApp
            </a>
          </div>
          <MobileMenu links={MENU} />
        </nav>

        <div className={s.heroRow}>
          <div className={s.heroCopy}>
            <p className={s.eyebrow}>
              <Star size={11} color="#B81435" />
              Agência de marca, marketing e tecnologia
            </p>
            <h1 className={s.title}>
              A gente faz seu negócio ser <Em>visto</Em>, lembrado e{" "}
              <span className={`${s.serif} ${s.chosen}`}>
                escolhido.
                <svg aria-hidden="true" viewBox="0 0 200 16" preserveAspectRatio="none" fill="none">
                  <path d="M3 10C40 3 70 14 105 8S165 4 197 9" stroke="#B81435" strokeWidth="4" strokeLinecap="round" />
                </svg>
              </span>
            </h1>
            <p className={s.sub}>
              Marca, Instagram, anúncios, site e sistema cuidados por um time só. Você foca no seu negócio, a gente cuida
              do resto.
            </p>
            <div className={s.actions}>
              <a href={ZAP_GERAL} className={s.btnPrimary} {...external}>
                <Whats size={22} color="#fff" />
                Chamar no WhatsApp
              </a>
              <a href="#planos" className={s.btnPlans}>
                Ver planos a partir de R$ 500
              </a>
            </div>
            <div className={s.note}>
              <svg aria-hidden="true" viewBox="0 0 60 40" fill="none" stroke="#6115AC" strokeWidth="2" strokeLinecap="round">
                <path d="M4 6C10 30 30 34 52 24" />
                <path d="M44 18l8 6-9 5" />
              </svg>
              <span className={s.serif}>resposta em até 24 h, sem fidelidade, e a gente vai até você</span>
            </div>
          </div>
          <div className={s.heroShow}>
            <Showcase />
          </div>
        </div>
      </div>
    </header>
  );
}

function Band() {
  return (
    <div className={s.band}>
      <p className={s.bandLabel}>Feito pra quem tem</p>
      <ul className={s.chips}>
        {FAIXA.map(([icon, label]) => (
          <li key={label}>
            <Icon name={icon} size={20} color="#F66F8A" />
            {label}
          </li>
        ))}
      </ul>
    </div>
  );
}

function WorkCard({ work }: { work: Work }) {
  const isExternal = work.href?.startsWith("http");
  const body = (
    <>
      <div className={s.cover} style={{ background: work.img && !work.img.logo ? "#EADCF5" : work.bg, color: work.ink }}>
        {work.img ? (
          <Image
            src={work.img.src}
            alt=""
            fill
            sizes="(max-width: 760px) 92px, (max-width: 1100px) 45vw, 270px"
            className={work.img.logo ? s.coverLogo : s.coverPhoto}
          />
        ) : (
          <span aria-hidden="true">{work.nome}</span>
        )}
      </div>
      <div className={s.workText}>
        <span className={s.kicker}>{work.tipo}</span>
        <h3>{work.nome}</h3>
        <p>{work.desc}</p>
        {work.resultado && (
          <span className={s.result}>
            <Icon name="trend" size={14} color="#6115AC" sw={2} />
            {work.resultado}
          </span>
        )}
      </div>
    </>
  );
  if (!work.href) return <article className={s.work}>{body}</article>;
  return (
    <a href={work.href} className={`${s.work} ${s.workLink}`} {...(isExternal ? external : {})}>
      {body}
    </a>
  );
}

function Proof() {
  return (
    <section id="trabalhos" className={s.section}>
      <div className={s.wrap}>
        <div className={s.headRow}>
          <h2 className={s.h2}>
            Trabalho de verdade, de gente <Em>daqui</Em>.
          </h2>
          <p className={s.onlyMobile}>Cada um com o que precisava.</p>
          <Link href="/portfolio" className={`${s.btnOutline} ${s.onlyDesktop}`}>
            Ver todos os trabalhos
          </Link>
        </div>
        <div className={s.works}>
          {WORKS.map((w) => (
            <WorkCard key={w.nome} work={w} />
          ))}
        </div>
        {DEPOIMENTOS.length > 0 && (
          <div className={s.testimonials}>
            {DEPOIMENTOS.map((d) => (
              <figure key={d.cliente}>
                <figcaption>
                  <Whats size={16} color="#1FA855" />
                  {d.cliente}
                </figcaption>
                <blockquote>
                  {d.texto}
                  {d.hora && <time>{d.hora}</time>}
                </blockquote>
                <span>
                  {d.negocio} · {d.bairro}
                </span>
              </figure>
            ))}
          </div>
        )}
        <Link href="/portfolio" className={`${s.btnOutline} ${s.onlyMobile}`}>
          Ver todos os trabalhos
        </Link>
      </div>
    </section>
  );
}

function Services() {
  return (
    <section id="servicos" className={s.section}>
      <div className={s.wrap}>
        <div className={s.headRow}>
          <h2 className={`${s.h2} ${s.h2Services}`}>
            Tudo que seu negócio precisa pra <Em>aparecer</Em>, num lugar só.
          </h2>
          <p className={s.headAside}>Num plano mensal ou avulso. Quem cuida é o mesmo time.</p>
        </div>
        <ServicesGrid total={SERVICES.length}>
          {SERVICES.map((svc, i) => (
            <article key={svc.art} className={`${s.service} ${i === 0 ? s.serviceDark : ""} ${svc.noCelular ? "" : s.serviceExtra}`}>
              <ServiceArt kind={svc.art} />
              <span className={s.kicker}>{svc.label}</span>
              <h3>{svc.title}</h3>
              <p>{svc.desc}</p>
            </article>
          ))}
        </ServicesGrid>
      </div>
    </section>
  );
}

function Steps() {
  return (
    <section id="como" className={s.section}>
      <div className={s.wrap}>
        <h2 className={`${s.h2} ${s.h2Center}`}>
          Do <Em>oi</Em> ao resultado<span className={s.onlyDesktop}>, em 3 passos</span>
        </h2>
        <div className={s.stepsBox}>
          <svg aria-hidden="true" viewBox="0 0 1000 80" preserveAspectRatio="none" className={s.thread} fill="none">
            <path d="M0 40C150 -10 330 90 500 40S850 -10 1000 40" stroke="#CEB0E8" strokeWidth="2.5" strokeDasharray="8 10" />
          </svg>
          <ol className={s.steps}>
            {PASSOS.map((p, i) => (
              <li key={p.title}>
                <span aria-hidden="true" className={`${s.stepIcon} ${p.dark ? s.stepIconDark : ""}`}>
                  <Icon name={p.icon} size={44} color={p.dark ? "#F66F8A" : "#32045B"} />
                </span>
                <div>
                  <span className={s.kicker}>Passo {i + 1}</span>
                  <h3>{p.title}</h3>
                  <p>{p.desc}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

function About() {
  return (
    <section id="sobre" className={s.section}>
      <div className={`${s.wrap} ${s.about}`}>
        <div className={s.aboutMedia}>
          <div className={s.aboutPhoto}>
            {BIA_FOTO ? (
              <Image src={BIA_FOTO} alt="Bia, fundadora da Ace" fill sizes="(max-width: 760px) 128px, 420px" />
            ) : (
              <Star size={72} color="#6115AC" />
            )}
          </div>
          <span aria-hidden="true" className={s.sticker}>
            feito na
            <br />
            <b className={s.serif}>ZL</b>
          </span>
          <span aria-hidden="true" className={s.pill}>
            design · código · estratégia
          </span>
        </div>
        <div className={s.aboutHead}>
          <span className={`${s.serif} ${s.hello}`}>prazer,</span>
          <h2 className={s.h2}>eu sou a Bia.</h2>
          <span className={s.aboutTag}>design · código · estratégia</span>
        </div>
        <div className={s.aboutText}>
          <p>
            Designer, desenvolvedora e estrategista, na zona leste de São Paulo. Criei a Ace pra provar que pequeno
            negócio também pode ter marca, estratégia e resultado.
          </p>
          <p>Do comércio da esquina à empresa grande: quem fala com você é quem faz.</p>
        </div>
      </div>
    </section>
  );
}

function Plans() {
  return (
    <div className={s.plans}>
      {PLANOS.map((p) => {
        const dark = Boolean(p.destaque);
        return (
          <article key={p.name} className={`${s.plan} ${dark ? s.planDark : ""}`}>
            {dark && <span className={s.planBadge}>mais escolhido</span>}
            <span aria-hidden="true" className={s.planIcon}>
              <Icon name={p.icon} size={24} color={dark ? "#F66F8A" : "#32045B"} />
            </span>
            <h3 className={s.planName}>{p.name}</h3>
            <p className={s.planTag}>{p.tagline}</p>
            <p className={s.planPrice}>
              {p.price}
              <span>/mês</span>
            </p>
            <a href={zap(`Oi, Ace! Quero o plano ${p.name}.`)} className={s.planCta} {...external}>
              <Whats size={18} color="#32045B" />
              Quero o {p.name}
            </a>
            <ul className={s.planList}>
              {p.features.map((f) => (
                <li key={f}>
                  <Icon name="check" size={16} color={dark ? "#F66F8A" : "#B81435"} sw={2.4} />
                  <span>{f}</span>
                </li>
              ))}
            </ul>
          </article>
        );
      })}
    </div>
  );
}

function Pricing() {
  return (
    <section id="planos" className={s.section}>
      <div className={s.wrap}>
        <h2 className={`${s.h2} ${s.h2Center}`}>Planos sem fidelidade</h2>
        <p className={s.lead}>
          Mais barato que contratar alguém de carteira assinada<span className={s.onlyDesktop}>, e com design, vídeo e anúncios no pacote</span>.
        </p>
        <Plans />
        <ul className={s.notes}>
          {NOTAS.map((n) => (
            <li key={n.icon}>
              <span aria-hidden="true">
                {n.icon === "whatsapp" ? <Whats size={22} color="#1FA855" /> : <Icon name={n.icon} size={22} color="#6115AC" />}
              </span>
              {n.texto}
            </li>
          ))}
        </ul>
        <p className={s.single}>
          Prefere só um serviço? Logo, site, fotos e impressos também saem avulsos. Tem mais de uma unidade? A gente
          conversa.{" "}
          <a href={zap("Oi, Ace! Quero um orçamento.")} {...external}>
            Pede um orçamento
          </a>
        </p>
      </div>
    </section>
  );
}

function Faq() {
  return (
    <section id="duvidas" className={s.section}>
      <div className={`${s.wrap} ${s.faq}`}>
        <div className={s.faqHead}>
          <h2 className={s.h2}>
            Dúvidas de quem tá <Em>chegando</Em>
          </h2>
          <p className={s.onlyDesktop}>O que todo mundo pergunta antes de fechar.</p>
          <a href={zap("Oi, Ace! Fiquei com uma dúvida.")} className={`${s.faqZap} ${s.onlyDesktop}`} {...external}>
            <Whats size={20} color="#1FA855" />
            Não achou? Chama no WhatsApp
          </a>
        </div>
        <div className={s.faqList}>
          {DUVIDAS.map((d, i) => (
            <details key={d.q} name="duvidas" open={i === 0}>
              <summary>
                {d.q}
                <span aria-hidden="true" />
              </summary>
              <p>{d.a}</p>
            </details>
          ))}
        </div>
        <a href={zap("Oi, Ace! Fiquei com uma dúvida.")} className={`${s.faqZap} ${s.onlyMobile}`} {...external}>
          <Whats size={20} color="#1FA855" />
          Não achou? Chama no WhatsApp
        </a>
      </div>
    </section>
  );
}

function FinalCta() {
  return (
    <section id="chamada" className={`${s.section} ${s.ctaSection}`}>
      <div className={s.wrap}>
        <div className={s.cta}>
          <Star size={80} color="#B81435" className={s.ctaStar1} />
          <Star size={26} color="#F66F8A" className={s.ctaStar2} />
          <Star size={52} color="#6115AC" className={s.ctaStar3} />
          <h2>
            Bora fazer seu negócio{" "}
            <span className={s.nowrap}>
              <Em rosa>aparecer?</Em>
            </span>
          </h2>
          <p>Começa pelo diagnóstico grátis: 12 perguntas de sim ou não, e você já sai sabendo o que fazer primeiro.</p>
          <div className={s.ctaActions}>
            <a href={ZAP_GERAL} className={s.btnPrimary} {...external}>
              <Whats size={20} color="#fff" />
              Chamar no WhatsApp
            </a>
            <Link href="/raio-x" className={s.btnGhost}>
              Fazer o diagnóstico grátis
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer id="rodape" className={s.footer}>
      <div className={s.wrap}>
        <div className={s.footRow}>
          <div className={s.footBrand}>
            <Image src="/images/opcao-c/logo-ace.png" alt="Ace" width={62} height={32} />
            <p>Agência de marca, marketing e tecnologia. Feita na zona leste de São Paulo.</p>
          </div>
          <div className={s.footCols}>
            <div>
              <h2>Fale com a gente</h2>
              <a href={ZAP_GERAL} className={s.footZap} {...external}>
                <Whats size={16} color="#1FA855" />
                {CONTATO.telefone}
              </a>
              <a href={CONTATO.instagramUrl} {...external}>
                {CONTATO.instagram}
              </a>
              <a href={`mailto:${CONTATO.email}`}>{CONTATO.email}</a>
              <span>Zona leste, São Paulo</span>
            </div>
            <div>
              <h2>Navegue</h2>
              {MENU.filter((l) => l.href !== "#como").map((l) => (
                <a key={l.href} href={l.href}>
                  {l.label}
                </a>
              ))}
            </div>
          </div>
        </div>
        <div className={s.copy}>© {new Date().getFullYear()} Ace. Todos os direitos reservados.</div>
      </div>
    </footer>
  );
}

export function VitrineHome() {
  return (
    <div className={`${vitrineSerif.variable} ${vitrineSans.variable} ${s.page}`}>
      <Hero />
      <main>
        <Band />
        <Proof />
        <Services />
        <Steps />
        <About />
        <Pricing />
        <Faq />
        <FinalCta />
      </main>
      <Footer />
      <FloatingWhats hideOn={["topo", "chamada", "rodape"]} />
    </div>
  );
}
