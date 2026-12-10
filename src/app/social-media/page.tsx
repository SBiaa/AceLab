import type { Metadata } from "next";
import { SocialMediaPage } from "@/components/social-media/SocialMediaPage";

export const metadata: Metadata = {
  title: "Planos de social media — Ace",
  description:
    "Gestão de redes sociais com estratégia: Instagram, Facebook, Google Meu Negócio e WhatsApp Business. Planos a partir de R$ 500/mês.",
  openGraph: {
    type: "website",
    locale: "pt_BR",
    siteName: "Ace",
    // Página com openGraph próprio não herda a imagem da raiz; aponta pra ela.
    images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: "Ace — O ás do seu negócio" }],
    title: "Planos de social media — Ace",
    description: "Instagram, Facebook, Google Meu Negócio e WhatsApp Business com estratégia. A partir de R$ 500/mês.",
  },
};

export default function Page() {
  return <SocialMediaPage />;
}
