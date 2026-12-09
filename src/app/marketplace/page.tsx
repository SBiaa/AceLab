import type { Metadata } from "next";
import { MarketplacePage } from "@/components/marketplace/MarketplacePage";

export const metadata: Metadata = {
  title: "Loja no Mercado Livre, Shopee e Nuvemshop — Ace",
  description:
    "Cadastro de produto, manutenção do catálogo e anúncios no Mercado Livre, Shopee e Nuvemshop. Implantação a partir de R$ 450 + mensalidade.",
};

export default function Page() {
  return <MarketplacePage />;
}
