/**
 * Conteúdo da home (versão "Vitrine").
 *
 * Tudo que ainda não tem valor confirmado fica `null` ou vazio aqui, e a página
 * simplesmente não mostra aquele pedaço. Preencheu, aparece.
 */

import { whatsappAceLink } from "@/lib/plano-itens";
import type { IconName } from "./icons";

export const zap = (mensagem: string) => whatsappAceLink(mensagem);
export const ZAP_GERAL = zap("Oi, Ace! Vim pelo site e quero conversar.");

/* ---------- respostas que faltam ---------- */

type Pendencias = {
  /** Ex.: "R$ 300" */
  verbaSugerida: string | null;
  /** Ex.: "1 visita por mês no Em Alta e 2 no No Topo" */
  visitas: string | null;
  /** Ex.: 30 */
  diasAvisoCancelamento: number | null;
  /** Ex.: "Pix, boleto ou cartão. Com nota fiscal e sem taxa de entrada." */
  pagamento: string | null;
};

export const PENDENCIAS: Pendencias = {
  verbaSugerida: null,
  visitas: null,
  diasAvisoCancelamento: null,
  pagamento: null,
};

/** Foto da Bia: salvar em public/images/opcao-c/ e colocar o caminho aqui. */
export const BIA_FOTO: string | null = null;

export const DEPOIMENTOS: { cliente: string; texto: string; negocio: string; bairro: string; hora?: string }[] = [];

/* ---------- abas da abertura ---------- */

export type Segment = {
  slug: string;
  tab: string;
  name: string;
  handle: string;
  status: string;
  icon: IconName;
  cat: string;
  cta: string;
  q: string;
  a: string;
  feed: (IconName | "star")[];
};

export const SEGMENTS: Segment[] = [
  {
    slug: "lanchonete", tab: "Lanchonete", name: "Seu Lanche", handle: "@seulanche", status: "Aberto hoje até 23h",
    icon: "burger", cat: "Lanchonete", cta: "Peça pelo WhatsApp",
    q: "Oi! Vocês entregam no Tatuapé?", a: "Entregamos sim! Chega em 30 min.",
    feed: ["burger", "fries", "drink", "star", "burger", "cup", "fries", "drink", "burger"],
  },
  {
    slug: "restaurante", tab: "Restaurante", name: "Seu Restaurante", handle: "@seurestaurante", status: "Almoço de seg. a sáb.",
    icon: "prato", cat: "Restaurante", cta: "Veja o cardápio do dia",
    q: "Faz entrega? Manda o cardápio!", a: "Faço sim! Hoje tem feijoada.",
    feed: ["prato", "panela", "drink", "star", "prato", "cup", "panela", "drink", "prato"],
  },
  {
    slug: "barbearia", tab: "Barbearia", name: "Sua Barbearia", handle: "@suabarbearia", status: "Horários livres hoje",
    icon: "scissors", cat: "Barbearia", cta: "Agende seu horário",
    q: "Tem horário quinta às 18h?", a: "Tem sim! Já deixei reservado pra você.",
    feed: ["scissors", "comb", "mustache", "star", "razor", "scissors", "comb", "mustache", "razor"],
  },
  {
    slug: "academia", tab: "Academia", name: "Sua Academia", handle: "@suaacademia", status: "Aula experimental grátis",
    icon: "dumbbell", cat: "Academia", cta: "Agende sua aula grátis",
    q: "Queria fazer uma aula experimental.", a: "Bora! Amanhã às 7h ou às 19h?",
    feed: ["dumbbell", "pulse", "kettle", "star", "timer", "dumbbell", "kettle", "pulse", "timer"],
  },
  {
    slug: "comercio", tab: "Loja / Comércio", name: "Sua Loja", handle: "@sualoja", status: "Novidades toda semana",
    icon: "bag", cat: "Comércio", cta: "Veja as novidades",
    q: "Ainda tem esse vestido no M?", a: "Tem sim! Separo pra você buscar?",
    feed: ["dress", "paw", "box", "star", "tag", "bag", "hanger", "paw", "box"],
  },
];

export const FAIXA: [IconName, string][] = [
  ["burger", "Lanchonetes"], ["cup", "Restaurantes"], ["scissors", "Barbearias"], ["mirror", "Salões de beleza"],
  ["dumbbell", "Academias e estúdios"], ["paw", "Pet shops"], ["hanger", "Lojas de roupa"],
  ["box", "Mercados e depósitos"], ["bag", "Lojas online"],
];

/* ---------- trabalhos ---------- */

export type Work = {
  nome: string;
  tipo: string;
  desc: string;
  bg: string;
  ink: string;
  img?: { src: string; logo?: boolean };
  href?: string;
  /** Resultado em número, confirmado com o cliente. Sem ele, o selo não aparece. */
  resultado?: string;
};

export const WORKS: Work[] = [
  {
    nome: "Barbearia Adelson Cerqueira", tipo: "Redes + Google + marca", bg: "#CEB0E8", ink: "#32045B",
    desc: "Gestão das redes e do perfil no Google, e identidade visual nova.",
  },
  {
    nome: "Golden", tipo: "Identidade visual", bg: "#EADCF5", ink: "#32045B",
    desc: "Nova marca pra loja que quer virar mercado: logo, cartazes de preço e impressos.",
  },
  {
    nome: "Novo Millenium", tipo: "Social media + sistema", bg: "#F6F0F9", ink: "#32045B",
    desc: "Redes sociais da ONG, em Ferraz, e o Conecta: matrículas, frequência e financeiro num painel só.",
    img: { src: "/images/work/novo-millenium/logo-novo-millenium.png", logo: true },
    href: "/trabalhos/novo-millenium",
  },
  {
    nome: "Alternative Space", tipo: "Marca + loja", bg: "#6115AC", ink: "#FFFFFF",
    desc: "Loja própria: marca, padrão visual e site.",
    img: { src: "/google/alternative-space.jpg" },
    href: "https://alternative-space.vercel.app",
  },
];

/* ---------- serviços ---------- */

export type ArtKind = "social" | "ads" | "marca" | "site" | "sistema" | "foto" | "impressos" | "lojas";

/** `noCelular`: os 4 que aparecem no celular antes de tocar em "Ver os 8 serviços". */
export const SERVICES: { art: ArtKind; label: string; title: string; desc: string; noCelular?: boolean }[] = [
  { art: "social", noCelular: true, label: "Social media", title: "Instagram postando toda semana", desc: "Com estratégia, sem você precisar abrir o app." },
  { art: "ads", noCelular: true, label: "Anúncios", title: "Anúncios no Instagram e no Google", desc: "Levam cliente pro seu WhatsApp. A verba é à parte: você decide quanto." },
  { art: "marca", label: "Marca", title: "Logo e identidade visual", desc: "Cores, letras e manual pra sua marca ser lembrada." },
  { art: "site", noCelular: true, label: "Site", title: "Site que aparece no Google", desc: "E que vira conversa no seu WhatsApp." },
  { art: "sistema", label: "Sistema", title: "Sistema sob medida", desc: "Agenda, cadastro e controle. Chega de caderninho." },
  { art: "foto", label: "Foto e vídeo", title: "Foto e vídeo feitos no seu negócio", desc: "Produto, ambiente e equipe, do jeito que o cliente vê." },
  { art: "impressos", label: "Impressos", title: "Cardápio, fachada e cartaz", desc: "Pra quem passa na frente entrar." },
  { art: "lojas", noCelular: true, label: "Lojas virtuais", title: "Venda na Shopee e no Mercado Livre", desc: "E na sua loja própria, com os anúncios cuidados." },
];

export const PASSOS: { icon: IconName | "star"; title: string; desc: string; dark?: boolean }[] = [
  { icon: "lupa", title: "Diagnóstico grátis", desc: "12 perguntas de sim ou não sobre Google, Instagram e WhatsApp. No fim, você vê as 3 coisas que mais fazem diferença." },
  { icon: "pin", title: "A gente vai até você", desc: "Resposta em até 24 h. Depois a gente conhece o seu negócio de perto, fotografa, grava e monta o plano." },
  { icon: "star", title: "A gente faz, você acompanha", desc: "Relatório todo mês, sem jargão, mostrando o que mudou.", dark: true },
];

/* ---------- planos ---------- */

export type HomePlan = {
  icon: IconName;
  name: string;
  price: string;
  tagline: string;
  features: string[];
  destaque?: boolean;
};

export const PLANOS: HomePlan[] = [
  {
    icon: "pin", name: "No Mapa", price: "R$ 500",
    tagline: "Pra quem ainda não aparece. A gente coloca você no radar.",
    features: [
      "Perfil no Google configurado", "WhatsApp Business completo", "Instagram e Facebook organizados",
      "Logo e cores da marca", "12 posts por mês (feed e stories)", "Relatório mensal",
    ],
  },
  {
    icon: "trend", name: "Em Alta", price: "R$ 900", destaque: true,
    tagline: "Pra quem já existe e quer crescer de verdade.",
    features: [
      "Tudo do No Mapa, e mais:", "20 posts por mês (feed, stories e reels)", "Até 4 vídeos curtos editados por mês",
      "1 arte extra por mês (cartaz, cardápio)", "Gestão dos anúncios (verba à parte)",
    ],
  },
  {
    icon: "crown", name: "No Topo", price: "R$ 1.500",
    tagline: "Pra quem quer marca completa e presença que impressiona.",
    features: [
      "Tudo do Em Alta, e mais:", "Até 8 vídeos curtos editados por mês", "Site ou landing page no 1º mês",
      "Marca completa, com manual de uso", "Materiais impressos", "Reunião mensal de estratégia",
    ],
  },
];

export const NOTAS: { icon: IconName | "whatsapp"; texto: string }[] = [
  {
    icon: "megafone",
    texto: PENDENCIAS.verbaSugerida
      ? `Verba dos anúncios à parte. Pra começar, a gente sugere a partir de ${PENDENCIAS.verbaSugerida} por mês.`
      : "Verba dos anúncios à parte: você decide quanto.",
  },
  { icon: "casa", texto: "Cancelou? Site, redes, logo e arquivos ficam com você." },
  {
    icon: "camera",
    texto: `A gente vai até o seu negócio pra fotografar e gravar${PENDENCIAS.visitas ? `: ${PENDENCIAS.visitas}` : ""}.`,
  },
  { icon: "whatsapp", texto: "Em todos os planos você fala direto com a gente no WhatsApp." },
];

/* ---------- dúvidas ---------- */

export const DUVIDAS: { q: string; a: string }[] = [
  {
    q: "Tem fidelidade?",
    a: `Não. O plano é mensal e você para quando quiser.${
      PENDENCIAS.diasAvisoCancelamento ? ` É só avisar com ${PENDENCIAS.diasAvisoCancelamento} dias de antecedência.` : ""
    }`,
  },
  {
    q: "A verba dos anúncios está no preço do plano?",
    a: `Não, ela é à parte e vai direto pro Instagram ou pro Google.${
      PENDENCIAS.verbaSugerida ? ` Pra começar, a gente sugere a partir de ${PENDENCIAS.verbaSugerida} por mês.` : ""
    } A criação e a gestão dos anúncios entram a partir do plano Em Alta.`,
  },
  { q: "Se eu cancelar, o que acontece com o site e as redes?", a: "Fica tudo com você: site, perfis, logo e arquivos." },
  {
    q: "Quem faz as fotos e os vídeos?",
    a: `A gente. Vamos até o seu negócio pra fotografar e gravar${PENDENCIAS.visitas ? `: ${PENDENCIAS.visitas}` : ""}.`,
  },
  {
    q: "Até onde vocês atendem?",
    a: "Somos da zona leste de São Paulo e vamos até o seu negócio. Fora de São Paulo, o trabalho é remoto e a visita é combinada à parte.",
  },
  {
    q: "Em quanto tempo vejo resultado?",
    a: "Depende de onde o seu negócio está hoje. No começo a gente arruma a base (Google, WhatsApp e Instagram), e todo mês o relatório mostra o que mudou.",
  },
  ...(PENDENCIAS.pagamento ? [{ q: "Como funciona o pagamento?", a: PENDENCIAS.pagamento }] : []),
  {
    q: "O que é o diagnóstico grátis?",
    a: "São 12 perguntas de sim ou não sobre como o seu negócio aparece no Google, no Instagram e no WhatsApp. No fim, você vê as 3 prioridades pra começar.",
  },
  {
    q: "Posso contratar só um serviço?",
    a: "Pode. Logo, site, fotos e impressos também saem avulsos. Tem mais de uma unidade? Chama no WhatsApp que a gente monta junto.",
  },
];

export const CONTATO = {
  telefone: "(11) 93407-0411",
  instagram: "@ace_4a",
  instagramUrl: "https://instagram.com/ace_4a",
  email: "contato@acelab.com.br",
};
