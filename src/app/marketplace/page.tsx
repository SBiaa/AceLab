import type { Metadata } from "next";
import { MarketplacePage } from "@/components/marketplace/MarketplacePage";

export const metadata: Metadata = {
  title: "Loja no Mercado Livre, Shopee e Nuvemshop — Ace",
  description:
    "Cadastro de produto, manutenção do catálogo e anúncios no Mercado Livre, Shopee e Nuvemshop. Implantação a partir de R$ 450 + mensalidade.",
  openGraph: {
    type: "website",
    locale: "pt_BR",
    siteName: "Ace",
    // Página com openGraph próprio não herda a imagem da raiz; aponta pra ela.
    images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: "Ace — O ás do seu negócio" }],
    title: "Sua loja no Mercado Livre, Shopee e Nuvemshop — Ace",
    description: "Cadastro de produto, manutenção do catálogo e anúncios — tudo cuidado pra você focar em vender.",
  },
};

export default function Page() {
  return <MarketplacePage />;
}
