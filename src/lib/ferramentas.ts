import type { IconName } from "@/components/area/icons";
import type { NivelAcesso, Papel } from "@/db/schema";
import { hojeISO } from "@/lib/format";

/**
 * Catálogo das ferramentas da plataforma. Para criar uma ferramenta nova:
 * 1) adicione uma entrada aqui; 2) chame `requireFerramenta("<chave>")` no topo das páginas e Server Actions dela.
 * Quem acessa cada uma é decidido no admin (/admin/ferramentas); enquanto ninguém mexer, vale `niveisPadrao`.
 * Recursos que podem ser cobrados à parte viram chaves próprias (ex.: o relatório do Insights).
 */
export type Ferramenta = {
  chave: string;
  nome: string;
  descricao: string;
  href: string;
  icone: IconName;
  niveisPadrao: NivelAcesso[];
  /** Página aberta ao público (sem login). O admin só liga/desliga; os níveis não se aplicam. */
  publica?: boolean;
  /** Sub-recurso de outra ferramenta: não aparece sozinho na vitrine. */
  dentroDe?: string;
};

export const FERRAMENTAS = [
  {
    chave: "insights",
    nome: "Insights das redes",
    descricao: "Registre seus posts e descubra que formato, dia e horário dão mais resultado.",
    href: "/ferramentas/insights",
    icone: "insights",
    niveisPadrao: ["membro"],
  },
  {
    chave: "insights_relatorio",
    nome: "Insights · relatório para imprimir",
    descricao: "Relatório do período pronto para salvar em PDF.",
    href: "/ferramentas/insights/relatorio",
    icone: "resultados",
    niveisPadrao: ["membro"],
    dentroDe: "insights",
  },
  {
    chave: "kit_google",
    nome: "Kit de avaliações no Google",
    descricao: "QR code e cartaz para pedir avaliações aos seus clientes.",
    href: "/lead/kit",
    icone: "entrega",
    niveisPadrao: ["membro"],
  },
  {
    chave: "comunidade",
    nome: "Comunidade",
    descricao: "Enquetes e relatos de outros negócios como o seu.",
    href: "/comunidade",
    icone: "comunidade",
    niveisPadrao: ["membro"],
  },
  {
    chave: "raio_x",
    nome: "Raio-X do seu negócio",
    descricao: "Sua nota de presença digital, de 0 a 10, com as 3 prioridades.",
    href: "/raio-x",
    icone: "olho",
    niveisPadrao: ["membro"],
    publica: true,
  },
] as const satisfies readonly Ferramenta[];

export type ChaveFerramenta = (typeof FERRAMENTAS)[number]["chave"];

export const NIVEIS: Record<NivelAcesso, { label: string; ajuda: string }> = {
  membro: { label: "Membros", ajuda: "Qualquer pessoa cadastrada, grátis. Marcar aqui libera para todo mundo." },
  assinante: { label: "Assinantes", ajuda: "Membros com assinatura da plataforma ativa." },
  cliente: { label: "Clientes", ajuda: "Empresas atendidas pela agência." },
};
export const NIVEIS_ORDEM = Object.keys(NIVEIS) as NivelAcesso[];

export function getFerramenta(chave: string): Ferramenta | undefined {
  return (FERRAMENTAS as readonly Ferramenta[]).find((f) => f.chave === chave);
}

export type Regra = { niveis: NivelAcesso[]; ativa: boolean };

/** Regra em vigor: a salva no banco, senão o padrão do catálogo. */
export function regraDe(f: Ferramenta, salva?: Regra | null): Regra {
  return salva ?? { niveis: [...f.niveisPadrao], ativa: true };
}

type AssinaturaLike = { status: string; inicio: string; fim: string | null };

/** Assinatura vale hoje: ativa ou em teste, já começou e não acabou. */
export function assinaturaVigente(a: AssinaturaLike, hoje = hojeISO()): boolean {
  return (a.status === "ativa" || a.status === "teste") && a.inicio <= hoje && (!a.fim || a.fim >= hoje);
}

/** Níveis de quem está logado. Todo logado é membro; admin tem todos. */
export function niveisDe(papel: Papel, assinaturas: AssinaturaLike[], hoje = hojeISO()): Set<NivelAcesso> {
  if (papel === "admin") return new Set(NIVEIS_ORDEM);
  const n = new Set<NivelAcesso>(["membro"]);
  if (papel === "cliente") n.add("cliente");
  if (assinaturas.some((a) => assinaturaVigente(a, hoje))) n.add("assinante");
  return n;
}

/** Pode usar? Admin sempre; ferramenta desligada, ninguém mais; senão basta ter um dos níveis marcados. */
export function liberada(regra: Regra, papel: Papel, niveis: Set<NivelAcesso>): boolean {
  if (papel === "admin") return true;
  if (!regra.ativa) return false;
  return regra.niveis.some((n) => niveis.has(n));
}

/** Frase para a tela de bloqueio: quem pode usar. */
export function quemPode(regra: Regra): string {
  const nomes = NIVEIS_ORDEM.filter((n) => regra.niveis.includes(n)).map((n) => NIVEIS[n].label.toLowerCase());
  if (!regra.ativa || nomes.length === 0) return "Esta ferramenta não está disponível no momento.";
  if (nomes.length === 1) return `Esta ferramenta é exclusiva para ${nomes[0]}.`;
  return `Esta ferramenta é para ${nomes.slice(0, -1).join(", ")} e ${nomes.at(-1)}.`;
}
