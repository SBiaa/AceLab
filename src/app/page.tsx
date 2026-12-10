import type { Metadata } from "next";
import { OficialHome } from "@/components/home/OficialHome";

export const metadata: Metadata = {
  title: "Ace — O ás do seu negócio",
  description:
    "Marca, redes sociais, site e sistema pro seu negócio aparecer e vender, num lugar só. Planos a partir de R$ 500/mês, sem fidelidade.",
  openGraph: {
    type: "website",
    locale: "pt_BR",
    siteName: "Ace",
    title: "Ace — O ás do seu negócio",
    description: "Design, conteúdo, tráfego, foto, site e sistema. Tudo que o seu negócio precisa pra aparecer e vender.",
  },
};

export default function Home() {
  return <OficialHome />;
}
