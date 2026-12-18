import Link from "next/link";
import { ConectaBadge } from "./ui/ConectaBadge";
import { ConectaButton } from "./ui/ConectaButton";
import { HeroIn } from "../ui/HeroIn";
import { SparkleIcon } from "../ui/icons";
import { whatsappLink } from "@/lib/data";
import { conectaScreenshots } from "@/lib/conecta-data";
import styles from "./ConectaHero.module.css";

/** A galeria só aparece quando houver print; sem ela, o botão "Ver telas" não tem pra onde ir. */
const hasScreens = conectaScreenshots.some((s) => s.src);

export function ConectaHero() {
  return (
    <>
      <div className={styles.nav}>
        <div className={styles.brand}>
          <span className={styles.brandMark}>C</span>
          <span className={styles.brandName}>Conecta</span>
        </div>
        <div className={styles.navRight}>
          <Link href="/" className={styles.backLink}>
            ← site da Ace Lab
          </Link>
          <ConectaButton variant="ghost" size="sm" href={whatsappLink}>
            Falar com a Ace Lab
          </ConectaButton>
        </div>
      </div>

      <div className={styles.hero}>
        <div className={`container ${styles.grid}`}>
          <div className={styles.copy}>
            <HeroIn>
              <ConectaBadge tone="primary" star className={styles.badge}>
                Sistema sob medida — em uso pela Novo Millenium
              </ConectaBadge>
            </HeroIn>
            <HeroIn i={1}>
              <h1 className={styles.headline}>Uma ONG inteira, organizada em um sistema só.</h1>
            </HeroIn>
            <HeroIn i={2}>
              <p className={styles.subhead}>
                O Conecta junta matrículas, frequência, financeiro, saúde e feed social num painel
                único — pensado pro público da melhor idade que a Novo Millenium atende no projeto
                Viva Bem com Hidro.
              </p>
            </HeroIn>
            <HeroIn i={3}>
              <div className={styles.actions}>
                {hasScreens ? (
                  <>
                    <ConectaButton
                      variant="primary"
                      size="lg"
                      href="#telas"
                      icon={<SparkleIcon width={18} height={18} />}
                    >
                      Ver telas do sistema
                    </ConectaButton>
                    <ConectaButton variant="ghost" size="lg" href="#quero-um-sistema">
                      Quero um sistema assim
                    </ConectaButton>
                  </>
                ) : (
                  <ConectaButton
                    variant="primary"
                    size="lg"
                    href="#quero-um-sistema"
                    icon={<SparkleIcon width={18} height={18} />}
                  >
                    Quero um sistema assim
                  </ConectaButton>
                )}
              </div>
            </HeroIn>
          </div>
          <HeroIn i={2} className={styles.visual}>
            <span className={styles.visualMark} aria-hidden="true">
              C
            </span>
            <span className={styles.visualName}>Conecta</span>
          </HeroIn>
        </div>
      </div>
    </>
  );
}
