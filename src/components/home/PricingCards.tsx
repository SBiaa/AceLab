import { whatsappLink } from "@/lib/data";
import { Star } from "./SiteChrome";
import { FadeUp, Item, Stagger } from "./ScrollFx";
import s from "./OficialHome.module.css";
import styles from "./PricingCards.module.css";

type Plan = {
  name: string;
  price: string;
  tagline: string;
  tone: "paper" | "brand" | "ink";
  features: string[];
};

/**
 * Cartões de plano/preço no estilo visual da home oficial.
 * O plano "brand" é o recomendado: ganha selo, fundo roxo vivo e o único botão cheio.
 * "ink" fica escuro (roxo noite) e "paper" claro, os dois com botão de contorno.
 */
export function PricingCards({ plans, ctaLabel = "Quero contratar" }: { plans: Plan[]; ctaLabel?: string }) {
  return (
    <Stagger className={styles.grid} stagger={0.06}>
      {plans.map((plan) => {
        const dark = plan.tone !== "paper";
        const destaque = plan.tone === "brand";
        const toneClass = destaque ? styles.cardBrand : plan.tone === "ink" ? styles.cardInk : "";
        return (
          <Item key={plan.name} className={`${styles.card} ${toneClass}`}>
            {destaque && <span className={`${s.tag} ${s.tagPink} ${styles.badge}`}>recomendado</span>}
            <h3 className={`${s.serif} ${styles.name}`}>{plan.name}</h3>
            <p className={`${s.serif} ${styles.price}`}>{plan.price}</p>
            <p className={styles.tagline}>{plan.tagline}</p>
            <ul className={styles.features}>
              {plan.features.map((f) => (
                <li className={styles.feature} key={f}>
                  <Star fill={dark ? "#F66F8A" : "#B81435"} size={9} className={styles.featureStar} />
                  <span>{f}</span>
                </li>
              ))}
            </ul>
            <a
              href={whatsappLink}
              target="_blank"
              rel="noopener noreferrer"
              className={`${s.btn} ${destaque ? s.btnP : dark ? s.btnG : s.btnO}`}
              style={{ alignSelf: "flex-start" }}
            >
              {ctaLabel}
            </a>
          </Item>
        );
      })}
    </Stagger>
  );
}

export function PricingFootNote({ children }: { children: React.ReactNode }) {
  return (
    <FadeUp>
      <p className={styles.footNote}>{children}</p>
    </FadeUp>
  );
}
