import type { PlanoItemTipo } from "@/db/schema";

/** Nomes na linguagem do cliente (sem jargão). */
export const TIPO_LABEL: Record<PlanoItemTipo, string> = {
  post_feed: "Posts no feed",
  story: "Stories",
  reels: "Reels (vídeos curtos no Instagram)",
  video_curto: "Vídeos curtos editados",
  peca_extra: "Peças gráficas extras",
  trafego_pago: "Anúncios pagos gerenciados pela Ace",
  relatorio: "Relatório mensal",
  reuniao: "Reunião mensal de estratégia",
  site: "Site ou página de vendas",
  identidade_visual: "Identidade visual",
  impressos: "Materiais impressos",
  google_meu_negocio: "Google Meu Negócio",
  whatsapp_business: "WhatsApp Business",
};

/** Ordem de exibição. */
export const TIPOS_ORDEM = Object.keys(TIPO_LABEL) as PlanoItemTipo[];

export function whatsappAceLink(mensagem: string): string {
  const numero = process.env.NEXT_PUBLIC_WHATSAPP_ACE ?? "5511934070411";
  return `https://wa.me/${numero}?text=${encodeURIComponent(mensagem)}`;
}
