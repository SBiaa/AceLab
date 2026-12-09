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

/** Cartões de plano/preço no estilo visual da home oficial. */
export function PricingCards({ plans, ctaLabel = "Quero contratar" }: { plans: Plan[]; ctaLabel?: string }) {
  return (
    <Stagger className={styles.grid} stagger={0.1}>
      {plans.map((plan) => {
        const dark = plan.tone !== "paper";
        return (
          <Item key={plan.name} className={`${styles.card} ${dark ? styles.cardDark : ""}`}>
            <span className={`${s.tag} ${dark ? s.tagPink : s.tagDark}`}>{plan.name}</span>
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
              className={`${s.btn} ${dark ? s.btnG : s.btnO}`}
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
