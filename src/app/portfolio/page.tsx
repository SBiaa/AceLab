import type { Metadata } from "next";
import { Fraunces, Poppins } from "next/font/google";
import { Portfolio } from "./Portfolio";
import styles from "./portfolio.module.css";

const display = Fraunces({ variable: "--pf-display", subsets: ["latin"], weight: "600" });
const body = Poppins({ variable: "--pf-body", subsets: ["latin"], weight: ["400", "500", "600"] });

export const metadata: Metadata = {
  title: "Portfólio · Bia — Ace",
  description: "Designer gráfica e desenvolvedora full-stack. Projetos feitos pela Ace e por conta própria.",
};

const Star = ({ size, fill }: { size: number; fill: string }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
    <path d="M12 0C13 8 16 11 24 12C16 13 13 16 12 24C11 16 8 13 0 12C8 11 11 8 12 0Z" fill={fill} />
  </svg>
);

const SKILLS = ["React", "Next.js", "React Native", "Node + PostgreSQL", "Identidade visual", "Social media"];

export default function PortfolioPage() {
  return (
    <div className={`${display.variable} ${body.variable} ${styles.page}`}>
      <header className={styles.header}>
        <a href="#topo" className={styles.logo}>
          Ace
          <Star size={14} fill="#B81435" />
        </a>
        <nav aria-label="Principal" className={styles.nav}>
          <a href="#trabalhos">Trabalhos</a>
          <a href="#quem">Quem joga</a>
          <a href="#contato" className={styles.navCta}>Bora conversar</a>
        </nav>
      </header>

      <section id="topo" className={styles.hero}>
        <p className={styles.eyebrow}>Portfólio · Bia</p>
        <h1>
          Designer que programa<span className={styles.red}>.</span>
        </h1>
        <p className={styles.lead}>
          Oi, eu sou a Bia: designer gráfica e desenvolvedora full-stack (React, Next.js, React Native, Node).
          Aqui estão projetos que fiz pela Ace, meu estúdio, e por conta própria.
        </p>
      </section>

      <Portfolio />

      <section id="quem" className={styles.quemWrap}>
        <div className={styles.quem}>
          <div className={styles.foto}>[sua foto]</div>
          <div className={styles.quemText}>
            <p className={`${styles.eyebrow} ${styles.red}`}>Quem joga</p>
            <h2>Oi, eu sou a Bia.</h2>
            <p className={styles.muted}>
              Vim do design gráfico e virei desenvolvedora full-stack. Na Ace, isso vira uma coisa só: a mesma pessoa
              pensa a marca, escreve o post e programa o sistema do seu negócio. Também atendo como freelancer em
              projetos de design e desenvolvimento.
            </p>
            <div className={styles.tags}>
              {SKILLS.map((s) => (
                <span key={s}>{s}</span>
              ))}
            </div>
            <div className={styles.links}>
              <a href="#contato">Baixar currículo dev</a>
              <a href="#contato">Baixar currículo designer</a>
            </div>
          </div>
        </div>
      </section>

      <section id="contato" className={styles.contatoWrap}>
        <div className={styles.contato}>
          <Star size={32} fill="#F66F8A" />
          <h2>Bora colocar seu negócio na mesa?</h2>
          <p>Respondo em até 24h.</p>
          <div className={styles.ctas}>
            <a href="https://wa.me/" className={styles.btnRed}>Chamar no WhatsApp</a>
            <a href="https://instagram.com/ace_4a" className={styles.btnGhost}>@ace_4a</a>
          </div>
        </div>
      </section>
    </div>
  );
}
