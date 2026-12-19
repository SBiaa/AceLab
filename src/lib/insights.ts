/**
 * Cálculos da ferramenta de Insights. Sem banco: recebe os posts e devolve números e frases.
 * Datas e horários são lidos no fuso de São Paulo.
 */
import type { PostTipo, RedeSocial } from "@/db/schema";

const TZ = "America/Sao_Paulo";

export const REDE_LABEL: Record<RedeSocial, string> = {
  instagram: "Instagram",
  tiktok: "TikTok",
  facebook: "Facebook",
  youtube: "YouTube",
  linkedin: "LinkedIn",
  threads: "Threads",
  pinterest: "Pinterest",
  x: "X (Twitter)",
};

/** Formatos que fazem sentido em cada rede (o formulário só mostra estes). */
export const FORMATOS_DA_REDE: Record<RedeSocial, PostTipo[]> = {
  instagram: ["feed", "carrossel", "reels", "story"],
  tiktok: ["video", "carrossel", "story"],
  facebook: ["feed", "carrossel", "reels", "story", "video"],
  youtube: ["video", "reels"],
  linkedin: ["feed", "carrossel", "video"],
  threads: ["feed", "carrossel", "video"],
  pinterest: ["feed", "video"],
  x: ["feed", "video"],
};

export const DIAS = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"] as const;
export const FAIXAS = {
  madrugada: "de madrugada (0h–6h)",
  manha: "de manhã (6h–12h)",
  tarde: "à tarde (12h–18h)",
  noite: "à noite (18h–24h)",
} as const;
export type Faixa = keyof typeof FAIXAS;

export type PostNumeros = {
  id: string;
  publicadoEm: Date;
  formato: PostTipo;
  tema: string | null;
  alcance: number;
  visualizacoes: number;
  curtidas: number;
  comentarios: number;
  salvamentos: number;
  compartilhamentos: number;
  seguidoresGanhos: number;
};

export function interacoes(p: PostNumeros): number {
  return p.curtidas + p.comentarios + p.salvamentos + p.compartilhamentos;
}

/** Interações ÷ pessoas alcançadas. null sem alcance informado. */
export function taxaEngajamento(p: PostNumeros): number | null {
  return p.alcance > 0 ? interacoes(p) / p.alcance : null;
}

/** Dia da semana (0 = domingo) e hora no fuso de São Paulo. */
export function diaEHora(d: Date): { dia: number; hora: number } {
  const partes = new Intl.DateTimeFormat("en-US", { timeZone: TZ, weekday: "short", hour: "2-digit", hourCycle: "h23" }).formatToParts(d);
  const wd = partes.find((p) => p.type === "weekday")?.value ?? "Sun";
  const hora = Number(partes.find((p) => p.type === "hour")?.value ?? 0);
  return { dia: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(wd), hora };
}

export function faixaDe(hora: number): Faixa {
  if (hora < 6) return "madrugada";
  if (hora < 12) return "manha";
  if (hora < 18) return "tarde";
  return "noite";
}

export type Resumo = {
  posts: number;
  alcance: number;
  alcanceMedio: number;
  interacoes: number;
  /** Soma das interações ÷ soma do alcance (posts sem alcance ficam de fora). null se não houver alcance. */
  taxa: number | null;
  salvamentos: number;
  compartilhamentos: number;
  seguidoresGanhos: number;
};

export function resumir(posts: PostNumeros[]): Resumo {
  const comAlcance = posts.filter((p) => p.alcance > 0);
  const alcance = posts.reduce((s, p) => s + p.alcance, 0);
  const interComAlcance = comAlcance.reduce((s, p) => s + interacoes(p), 0);
  return {
    posts: posts.length,
    alcance,
    alcanceMedio: posts.length ? Math.round(alcance / posts.length) : 0,
    interacoes: posts.reduce((s, p) => s + interacoes(p), 0),
    taxa: alcance > 0 ? interComAlcance / alcance : null,
    salvamentos: posts.reduce((s, p) => s + p.salvamentos, 0),
    compartilhamentos: posts.reduce((s, p) => s + p.compartilhamentos, 0),
    seguidoresGanhos: posts.reduce((s, p) => s + p.seguidoresGanhos, 0),
  };
}

export type Grupo<K extends string | number> = { grupo: K } & Resumo;

function agrupar<K extends string | number>(posts: PostNumeros[], chave: (p: PostNumeros) => K): Grupo<K>[] {
  const m = new Map<K, PostNumeros[]>();
  for (const p of posts) {
    const k = chave(p);
    m.set(k, [...(m.get(k) ?? []), p]);
  }
  return [...m.entries()].map(([grupo, ps]) => ({ grupo, ...resumir(ps) })).sort((a, b) => b.alcanceMedio - a.alcanceMedio);
}

export const porFormato = (posts: PostNumeros[]) => agrupar(posts, (p) => p.formato);
export const porDia = (posts: PostNumeros[]) => agrupar(posts, (p) => diaEHora(p.publicadoEm).dia);
export const porFaixa = (posts: PostNumeros[]) => agrupar(posts, (p) => faixaDe(diaEHora(p.publicadoEm).hora));

/** Melhores posts: maior taxa de engajamento (empate: maior alcance). */
export function melhoresPosts(posts: PostNumeros[], n = 3): PostNumeros[] {
  return [...posts].sort((a, b) => (taxaEngajamento(b) ?? -1) - (taxaEngajamento(a) ?? -1) || b.alcance - a.alcance).slice(0, n);
}

/** Alcance somado por mês, dos `meses` últimos até `ate` (inclusive), no formato do gráfico de barras. */
export function alcancePorMes(posts: PostNumeros[], ate: Date, meses = 6): { competencia: string; alcance: number }[] {
  const mesDe = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit" }).format(d);
  const [y, m] = mesDe(ate).split("-").map(Number);
  const lista: { competencia: string; alcance: number }[] = [];
  for (let i = meses - 1; i >= 0; i--) {
    const d = new Date(Date.UTC(y, m - 1 - i, 1));
    lista.push({ competencia: `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-01`, alcance: 0 });
  }
  for (const p of posts) {
    const item = lista.find((l) => l.competencia.startsWith(mesDe(p.publicadoEm)));
    if (item) item.alcance += p.alcance;
  }
  return lista;
}

/** Variação % (arredondada) de `antes` para `agora`. null se não há base. */
export function variacao(agora: number, antes: number): number | null {
  return antes > 0 ? Math.round(((agora - antes) / antes) * 100) : null;
}

const pct = (x: number) => `${(x * 100).toFixed(1).replace(".", ",")}%`;
const vezes = (x: number) => `${x.toFixed(1).replace(".", ",")}×`;
const num = (x: number) => new Intl.NumberFormat("pt-BR").format(x);
const PLURAL: Record<PostTipo, string> = { feed: "posts de feed", carrossel: "carrosséis", reels: "reels", story: "stories", video: "vídeos" };
const plural = (f: PostTipo) => PLURAL[f];

/** Mínimo de posts num grupo para ele entrar numa comparação. */
export const MIN_GRUPO = 2;
export const MIN_POSTS = 3;

/**
 * Frases em linguagem simples sobre o período. `anteriores` = posts do período anterior de mesmo tamanho.
 * Só afirma um padrão quando há posts suficientes dos dois lados da comparação.
 */
export function gerarInsights(posts: PostNumeros[], anteriores: PostNumeros[] = [], diasPeriodo = 30): string[] {
  if (posts.length < MIN_POSTS) {
    return [`Registre pelo menos ${MIN_POSTS} posts neste período para começarmos a ver padrões. Até agora: ${posts.length}.`];
  }
  const frases: string[] = [];
  const r = resumir(posts);

  const formatos = porFormato(posts).filter((g) => g.posts >= MIN_GRUPO && g.alcanceMedio > 0);
  if (formatos.length >= 2) {
    const [melhor, pior] = [formatos[0], formatos.at(-1)!];
    const x = melhor.alcanceMedio / pior.alcanceMedio;
    if (x >= 1.2) frases.push(`Seus ${plural(melhor.grupo)} alcançaram ${vezes(x)} mais pessoas que seus ${plural(pior.grupo)}, em média.`);
  }

  const dias = porDia(posts).filter((g) => g.posts >= MIN_GRUPO && g.taxa !== null);
  if (dias.length >= 2) {
    const melhor = [...dias].sort((a, b) => b.taxa! - a.taxa!)[0];
    const dia = DIAS[melhor.grupo];
    frases.push(`O que você posta ${dia === "sábado" || dia === "domingo" ? "no" : "na"} ${dia} engaja mais: ${pct(melhor.taxa!)} das pessoas alcançadas interagiram.`);
  }

  const faixas = porFaixa(posts).filter((g) => g.posts >= MIN_GRUPO);
  if (faixas.length >= 2) {
    const melhor = faixas[0];
    frases.push(`Posts publicados ${FAIXAS[melhor.grupo]} alcançaram em média ${num(melhor.alcanceMedio)} pessoas, o seu melhor horário até agora.`);
  }

  if (r.interacoes > 0 && (r.salvamentos + r.compartilhamentos) / r.interacoes >= 0.25) {
    frases.push("Muita gente está salvando ou enviando seus posts para alguém. Isso mostra conteúdo útil: vale fazer mais nesse estilo.");
  }

  if (anteriores.length >= MIN_POSTS) {
    const a = resumir(anteriores);
    const v = variacao(r.alcance, a.alcance);
    if (v !== null && v !== 0) {
      frases.push(`Você alcançou ${Math.abs(v)}% ${v > 0 ? "mais" : "menos"} pessoas do que nos ${diasPeriodo} dias anteriores.`);
    }
  }

  const porSemana = (posts.length / diasPeriodo) * 7;
  if (porSemana < 2) {
    frases.push(
      porSemana < 1
        ? "Você postou menos de uma vez por semana. Postar com mais constância costuma aumentar o alcance."
        : `Você postou cerca de ${porSemana.toFixed(1).replace(".", ",")} vezes por semana. Postar com mais constância costuma aumentar o alcance.`
    );
  }

  if (frases.length === 0) frases.push("Seus posts estão com resultados parecidos entre si. Continue registrando para os padrões aparecerem.");
  return frases;
}
