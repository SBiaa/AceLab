import { Star } from "../ui/Star";
import { Card } from "../ui/Card";
import { Button } from "../ui/Button";
import { Reveal, RevealGroup, RevealItem } from "../ui/Reveal";
import { marketplacePlans, whatsappLink } from "@/lib/data";
import styles from "./Plans.module.css";

export function MarketplacePlans() {
  return (
    <div className={`section ${styles.wrap}`}>
      <div className="container">
        <Reveal>
          <p className="eyebrow" style={{ textAlign: "center" }}>
            loja nos marketplaces
          </p>
          <h2 className={`h-display ${styles.heading}`}>Cadastro, manutenção e anúncios</h2>
          <p className={`bodyCopy ${styles.subhead}`}>
            Escolha quantas plataformas você quer tocar. O valor de implantação é cobrado uma vez;
            a mensalidade cobre a manutenção e os anúncios.
          </p>
        </Reveal>
        <RevealGroup className={styles.grid}>
          {marketplacePlans.map((plan) => (
            <RevealItem key={plan.name} className={styles.card}>
              <Card
                tone={plan.tone}
                gradient={plan.gradient}
                padding="lg"
                style={{ display: "flex", flexDirection: "column", height: "100%" }}
              >
                <div className={styles.cardInner}>
                  <div>
                    <p className={styles.name} style={{ color: plan.textColor }}>
                      {plan.name}
                    </p>
                    <p className={styles.price} style={{ color: plan.textColor }}>
                      {plan.price}
                    </p>
                    <p className={styles.tagline} style={{ color: plan.mutedColor }}>
                      {plan.tagline}
                    </p>
                  </div>
                  <div className={styles.features}>
                    {plan.features.map((f) => (
                      <div className={styles.featureRow} key={f}>
                        <Star size={10} color={plan.starColor} className={styles.featureStar} />
                        <p className={styles.featureText} style={{ color: plan.textColor }}>
                          {f}
                        </p>
                      </div>
                    ))}
                  </div>
                  <Button variant={plan.buttonVariant} fullWidth href={whatsappLink}>
                    Quero essa loja
                  </Button>
                </div>
              </Card>
            </RevealItem>
          ))}
        </RevealGroup>
        <Reveal>
          <p className={`bodyCopy ${styles.footNote}`}>
            A verba investida em anúncios dentro de cada plataforma é paga direto pra ela, à parte
            da mensalidade. Implantação é cobrada uma única vez, por loja.
          </p>
        </Reveal>
      </div>
    </div>
  );
}
