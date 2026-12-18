import Image from "next/image";
import Link from "next/link";
import { whatsappLink } from "@/lib/data";
import { FadeUp } from "./ScrollFx";
import { NavMenu } from "./NavMenu";
import s from "./OficialHome.module.css";

/** A estrela de quatro pontas da marca. Reaproveitada em toda página "Opção C". */
export function Star({ fill, size, className }: { fill?: string; size?: number | string; className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 100 100" width={size} height={size} className={className}>
      <path
        d="M50 0C54 28 72 46 100 50C72 54 54 72 50 100C46 72 28 54 0 50C28 46 46 28 50 0Z"
        fill={fill ?? "none"}
      />
    </svg>
  );
}

/** Onda que faz a transição entre uma seção e outra. */
export function Wave({ from, to, d }: { from: string; to: string; d: string }) {
  return (
    <div className={s.wave} style={{ background: from }} aria-hidden="true">
      <svg viewBox="0 0 1440 120" preserveAspectRatio="none">
        <path d={d} fill={to} />
      </svg>
    </div>
  );
}

const NAV_LINKS = [
  { label: "Trabalhos", href: "/#trabalhos" },
  { label: "Serviços", href: "/#servicos" },
  { label: "Planos de social media", href: "/social-media" },
  { label: "Marketplaces", href: "/marketplace" },
  { label: "Blog", href: "/blog" },
  { label: "Área do cliente", href: "/entrar" },
];

/** Barra de navegação usada em toda página no estilo da home oficial. */
export function SiteNav() {
  return (
    <nav className={s.nav} aria-label="Principal">
      <Link href="/" aria-label="Ace, página inicial">
        <Image src="/images/opcao-c/logo-ace.png" alt="Ace" width={70} height={36} className={s.navLogo} priority />
      </Link>
      <div className={s.navLinks}>
        {NAV_LINKS.map((link) => (
          <Link key={link.href} href={link.href}>
            {link.label}
          </Link>
        ))}
        {/* Contorno, não preenchido: o botão cheio da primeira dobra é o CTA do herói. */}
        <a href={whatsappLink} className={`${s.btn} ${s.btnO} ${s.btnSm}`} target="_blank" rel="noopener noreferrer">
          Falar no WhatsApp
        </a>
        <NavMenu links={NAV_LINKS} />
      </div>
    </nav>
  );
}

/** Chamada final + rodapé, iguais em toda página no estilo da home. */
export function SiteFinalCta({
  title = (
    <>
      Tem um projeto? Bora pra <em>mesa.</em>
    </>
  ),
  subtitle = "Conta o que você precisa e eu te respondo em até 24 horas.",
}: {
  title?: React.ReactNode;
  subtitle?: string;
}) {
  return (
    <section className={s.final}>
      <Star className={`${s.spin} ${s.finalStar}`} />
      <FadeUp className={`${s.wrap} ${s.center}`} y={48}>
        <h2 className={`${s.serif} ${s.finalTitle}`}>{title}</h2>
        <p className={s.finalSub}>{subtitle}</p>
        <div className={`${s.actions} ${s.actionsCenter}`}>
          <a href={whatsappLink} className={`${s.btn} ${s.btnP}`} target="_blank" rel="noopener noreferrer">
            Chamar no WhatsApp
          </a>
          <Link href="/comecar" className={`${s.btn} ${s.btnG}`}>
            Pedir um orçamento
          </Link>
        </div>
      </FadeUp>

      <footer className={s.foot}>
        <div className={`${s.wrap} ${s.footInner}`}>
          <div className={s.footCol}>
            <Image src="/images/opcao-c/logo-ace-branco.png" alt="Ace" width={80} height={40} className={s.footLogo} />
            <p>O ás do seu negócio.</p>
          </div>
          <div className={`${s.footCol} ${s.footContact}`}>
            <div>tel — 11 9 3407 0411</div>
            <div>instagram — @ace_4a</div>
            <div>email — contato@acelab.com.br</div>
          </div>
          <div className={s.copy}>© {new Date().getFullYear()} Ace. Todos os direitos reservados.</div>
        </div>
      </footer>
    </section>
  );
}
