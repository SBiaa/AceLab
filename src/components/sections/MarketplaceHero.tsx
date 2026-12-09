import { Button } from "../ui/Button";
import { Reveal } from "../ui/Reveal";
import { whatsappLink } from "@/lib/data";
import { HeroParallax } from "./HeroParallax";
import styles from "./Hero.module.css";

export function MarketplaceHero() {
  return (
    <HeroParallax className={`${styles.hero} grain`}>
      <div className={`container section ${styles.inner}`}>
        <Reveal delay={0.08}>
          <h1 className={`h-display ${styles.headline}`}>
            Sua loja no Mercado Livre, Shopee e Nuvemshop, tocada por quem entende.
          </h1>
        </Reveal>
        <Reveal delay={0.16}>
          <p className={`bodyCopy ${styles.subhead}`}>
            Cadastro de produto, manutenção do catálogo e anúncios — tudo cuidado pra você focar em
            vender, não em ficar atualizando plataforma.
          </p>
        </Reveal>
        <Reveal delay={0.24}>
          <Button variant="accent" size="lg" href={whatsappLink}>
            Falar no WhatsApp
          </Button>
        </Reveal>
      </div>
    </HeroParallax>
  );
}
