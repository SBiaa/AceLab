import type { Metadata } from "next";
import { SocialMediaPage } from "@/components/social-media/SocialMediaPage";

export const metadata: Metadata = {
  title: "Planos de social media — Ace",
  description:
    "Gestão de redes sociais com estratégia: Instagram, Facebook, Google Meu Negócio e WhatsApp Business. Planos a partir de R$ 500/mês.",
};

export default function Page() {
  return <SocialMediaPage />;
}
