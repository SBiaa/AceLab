/**
 * Tags do perfil de membro da comunidade. Ramos e canais ficam em código (fácil de ampliar sem migração);
 * tempo de mercado e faturamento são enums no banco.
 */
import type { FaixaFaturamento, TempoMercado, VotoPosicao } from "@/db/schema";

export const RAMOS = {
  moda: "Moda e vestuário",
  calcados_acessorios: "Calçados e acessórios",
  beleza: "Beleza e estética",
  alimentacao: "Alimentação e bebidas",
  saude: "Saúde e bem-estar",
  casa_decoracao: "Casa e decoração",
  arquitetura: "Arquitetura e projetos",
  arte_artesanato: "Arte e artesanato",
  pet: "Pet",
  educacao: "Educação e cursos",
  servicos: "Serviços",
  tecnologia: "Tecnologia",
  outro: "Outro",
} as const;
export type Ramo = keyof typeof RAMOS;

export const CANAIS = {
  instagram: "Instagram",
  tiktok: "TikTok",
  whatsapp: "WhatsApp",
  loja_fisica: "Loja física",
  nuvemshop: "Nuvemshop",
  shopify: "Shopify",
  site_proprio: "Site próprio",
  marketplace: "Marketplace (Shopee, Mercado Livre…)",
  google: "Google",
  feiras: "Feiras e eventos",
} as const;
export type Canal = keyof typeof CANAIS;

export const TEMPO_MERCADO: Record<TempoMercado, string> = {
  menos_1: "Menos de 1 ano",
  "1_3": "1 a 3 anos",
  "3_5": "3 a 5 anos",
  "5_10": "5 a 10 anos",
  mais_10: "Mais de 10 anos",
};

export const FATURAMENTO: Record<FaixaFaturamento, string> = {
  ate_10k: "Até R$ 10 mil/mês",
  "10_30k": "R$ 10 a 30 mil/mês",
  "30_100k": "R$ 30 a 100 mil/mês",
  "100_300k": "R$ 100 a 300 mil/mês",
  mais_300k: "Mais de R$ 300 mil/mês",
  prefiro_nao: "Prefiro não dizer",
};

export const POSICAO: Record<VotoPosicao, string> = {
  concordo: "Na minha também",
  discordo: "Na minha não",
  neutro: "Não sei / não se aplica",
};

export const UFS = [
  "AC", "AL", "AP", "AM", "BA", "CE", "DF", "ES", "GO", "MA", "MT", "MS", "MG", "PA", "PB",
  "PR", "PE", "PI", "RJ", "RN", "RS", "RO", "RR", "SC", "SP", "SE", "TO",
] as const;

/** Recorte mínimo para mostrar percentuais: abaixo disso, ninguém consegue adivinhar quem votou o quê. */
export const MIN_AMOSTRA = 5;

export const ehRamo = (v: string): v is Ramo => v in RAMOS;
export const ehCanal = (v: string): v is Canal => v in CANAIS;
export const nomeRamo = (v: string | null | undefined) => (v && ehRamo(v) ? RAMOS[v] : v ?? "");
