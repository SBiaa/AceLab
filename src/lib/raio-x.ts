/**
 * Raio-X do seu negócio — questionário de regras simples (sem scraping).
 * A nota é calculada só com o que a pessoa respondeu; por isso o resultado sempre diz "com base nas suas respostas".
 * Mudou pesos ou perguntas? Aumente VERSAO_REGRAS: cada Raio-X guarda a versão com que foi calculado.
 */
export const VERSAO_REGRAS = "v1";

export type Bloco = "google" | "instagram" | "whatsapp" | "conversao";

export type Pergunta = {
  id: string;
  bloco: Bloco;
  texto: string;
  /** peso na nota (soma de todos = PESO_TOTAL) */
  peso: number;
  /** o que fazer quando a resposta é "não" — vira uma das 3 prioridades */
  prioridade: { titulo: string; acao: string };
};

export const BLOCOS: Record<Bloco, string> = {
  google: "Google",
  instagram: "Instagram",
  whatsapp: "WhatsApp",
  conversao: "Como o cliente chama você",
};

export const PERGUNTAS: Pergunta[] = [
  {
    id: "g_perfil", bloco: "google", peso: 3,
    texto: "Seu negócio aparece no Google Maps quando alguém busca pelo nome?",
    prioridade: { titulo: "Crie ou reivindique seu perfil no Google", acao: "Quem procura “perto de mim” só encontra quem tem perfil no Google. É grátis e é o jeito mais rápido de aparecer para quem já quer comprar." },
  },
  {
    id: "g_fotos", bloco: "google", peso: 2,
    texto: "O perfil tem fotos novas (dos últimos 3 meses)?",
    prioridade: { titulo: "Atualize as fotos do Google", acao: "Perfis com fotos recentes recebem mais cliques e mais pedidos de rota. Suba fotos da fachada, do produto e do atendimento." },
  },
  {
    id: "g_horario", bloco: "google", peso: 2,
    texto: "Horário de funcionamento e telefone estão certos e atualizados?",
    prioridade: { titulo: "Corrija horário e telefone no Google", acao: "Informação errada faz o cliente desistir ou chegar com a porta fechada. Confira horário, telefone e feriados." },
  },
  {
    id: "g_avaliacoes", bloco: "google", peso: 3,
    texto: "Você tem mais de 20 avaliações e responde as novas?",
    prioridade: { titulo: "Junte mais avaliações no Google", acao: "Avaliações são o que mais convence quem não te conhece. Peça para clientes satisfeitos avaliarem (a Ace tem um kit com QR code para isso) e responda todas." },
  },
  {
    id: "i_bio", bloco: "instagram", peso: 2,
    texto: "A bio do Instagram diz o que você vende e onde fica?",
    prioridade: { titulo: "Reescreva a bio do Instagram", acao: "Em 3 segundos a pessoa precisa entender o que você faz, onde fica e como chamar. Bio vaga perde cliente." },
  },
  {
    id: "i_link", bloco: "instagram", peso: 2,
    texto: "Tem link para WhatsApp ou site na bio?",
    prioridade: { titulo: "Coloque um link para o seu WhatsApp na bio", acao: "Quem gostou do perfil precisa de um caminho de um toque até você. Sem link, parte do interesse se perde." },
  },
  {
    id: "i_frequencia", bloco: "instagram", peso: 3,
    texto: "Você posta pelo menos uma vez por semana?",
    prioridade: { titulo: "Poste com regularidade", acao: "Perfil parado passa a impressão de negócio fechado. Uma rotina simples (1 a 3 posts por semana) já muda a percepção." },
  },
  {
    id: "i_identidade", bloco: "instagram", peso: 2,
    texto: "Seus posts seguem o mesmo visual (cores, logo, estilo)?",
    prioridade: { titulo: "Padronize o visual dos posts", acao: "Cores, fonte e logo repetidos fazem o cliente reconhecer você de longe e passam mais profissionalismo." },
  },
  {
    id: "w_business", bloco: "whatsapp", peso: 2,
    texto: "Usa o WhatsApp Business (com perfil, catálogo ou resposta automática)?",
    prioridade: { titulo: "Configure o WhatsApp Business", acao: "Perfil com horário, catálogo e mensagem de boas-vindas deixa o atendimento mais organizado e mais confiável." },
  },
  {
    id: "w_resposta", bloco: "whatsapp", peso: 2,
    texto: "Você responde os clientes em até 1 hora no horário comercial?",
    prioridade: { titulo: "Responda mais rápido no WhatsApp", acao: "Quem pergunta preço costuma falar com 3 lugares ao mesmo tempo: quem responde primeiro leva a venda." },
  },
  {
    id: "c_site", bloco: "conversao", peso: 2,
    texto: "Tem site ou página de vendas própria?",
    prioridade: { titulo: "Tenha uma página sua na internet", acao: "Um site simples reúne produtos, preços, endereço e botão de WhatsApp, e aparece quando o cliente busca no Google." },
  },
  {
    id: "c_chamada", bloco: "conversao", peso: 1,
    texto: "Em todo lugar (Google, Instagram, fachada) o cliente sabe como te chamar?",
    prioridade: { titulo: "Deixe o caminho de contato óbvio", acao: "Botão, link ou QR code em todo lugar: quanto menos passos entre ver você e falar com você, mais conversas." },
  },
];

export const PESO_TOTAL = PERGUNTAS.reduce((s, p) => s + p.peso, 0);

export type Respostas = Record<string, boolean>;

export type Resultado = {
  /** nota de 0 a 10 com uma casa decimal, guardada x10 (inteiro) */
  notaX10: number;
  nota: number;
  faixa: string;
  /** até 3 prioridades: as perguntas de maior peso respondidas "não" */
  prioridades: { id: string; titulo: string; acao: string }[];
};

export function faixaDaNota(nota: number): string {
  if (nota >= 8.5) return "Presença forte";
  if (nota >= 6.5) return "Bom caminho";
  if (nota >= 4) return "Presença em construção";
  return "Muito espaço para crescer";
}

/** Pergunta não respondida conta como "não". */
export function calcularRaioX(respostas: Respostas): Resultado {
  const pontos = PERGUNTAS.reduce((s, p) => s + (respostas[p.id] === true ? p.peso : 0), 0);
  const notaX10 = Math.round((pontos / PESO_TOTAL) * 100);
  const nota = notaX10 / 10;
  const prioridades = PERGUNTAS.filter((p) => respostas[p.id] !== true)
    .map((p, ordem) => ({ p, ordem }))
    .sort((a, b) => b.p.peso - a.p.peso || a.ordem - b.ordem)
    .slice(0, 3)
    .map(({ p }) => ({ id: p.id, ...p.prioridade }));
  return { notaX10, nota, faixa: faixaDaNota(nota), prioridades };
}

/** Prioridades guardadas (ids) → texto atual das regras. Ids desconhecidos (regras antigas) são ignorados. */
export function prioridadesPorId(ids: string[]) {
  return ids
    .map((id) => PERGUNTAS.find((p) => p.id === id))
    .filter((p): p is Pergunta => !!p)
    .map((p) => ({ id: p.id, ...p.prioridade }));
}
