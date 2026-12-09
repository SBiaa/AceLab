import type { Metadata } from "next";
import { Header } from "@/components/sections/Header";
import { MarketplaceHero } from "@/components/sections/MarketplaceHero";
import { MarketplacePlans } from "@/components/sections/MarketplacePlans";
import { HowItWorks } from "@/components/sections/HowItWorks";
import { Faq } from "@/components/sections/Faq";
import { CtaFinal } from "@/components/sections/CtaFinal";
import { Footer } from "@/components/sections/Footer";
import { marketplaceFaqs } from "@/lib/data";

export const metadata: Metadata = {
  title: "Loja no Mercado Livre, Shopee e Nuvemshop — Ace Lab",
  description:
    "Cadastro de produto, manutenção do catálogo e anúncios no Mercado Livre, Shopee e Nuvemshop. Implantação a partir de R$ 450 + mensalidade.",
};

export default function MarketplacePage() {
  return (
    <>
      <Header />
      <main>
        <MarketplaceHero />
        <MarketplacePlans />
        <HowItWorks />
        <Faq items={marketplaceFaqs} />
        <CtaFinal />
        <Footer />
      </main>
    </>
  );
}
