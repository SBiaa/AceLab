import { getOrm, type InsightsPost } from "@/db";
import { alcancePorMes, gerarInsights, melhoresPosts, porDia, porFaixa, porFormato, resumir, variacao } from "@/lib/insights";
import type { Actor } from "@/server/dal";
import { listPerfis, listPostsInsights, listSeguidores } from "@/server/dal-insights";

export const PERIODOS = { "30": "Últimos 30 dias", "90": "Últimos 90 dias", "365": "Último ano" } as const;
export type Periodo = keyof typeof PERIODOS;
export type Busca = { perfil?: string; periodo?: string };

const DIA = 24 * 60 * 60_000;

/** Tudo que o painel e o relatório mostram, para o perfil e o período escolhidos. */
export async function carregarPainel(actor: Actor, busca: Busca, agora = new Date()) {
  const db = getOrm();
  const perfis = await listPerfis(db, actor);
  const perfil = perfis.find((p) => p.id === busca.perfil) ?? null;
  const periodo: Periodo = busca.periodo && busca.periodo in PERIODOS ? (busca.periodo as Periodo) : "30";
  const dias = Number(periodo);
  const desde = new Date(agora.getTime() - dias * DIA);
  const desdeAnterior = new Date(agora.getTime() - 2 * dias * DIA);
  const seisMeses = new Date(Date.UTC(agora.getUTCFullYear(), agora.getUTCMonth() - 6, 1));

  const [todos, seguidores] = await Promise.all([
    listPostsInsights(db, actor, { perfilId: perfil?.id, desde: desdeAnterior < seisMeses ? desdeAnterior : seisMeses }),
    perfil ? listSeguidores(db, actor, perfil.id) : Promise.resolve([]),
  ]);
  const posts: InsightsPost[] = todos.filter((p) => p.publicadoEm >= desde);
  const anteriores = todos.filter((p) => p.publicadoEm >= desdeAnterior && p.publicadoEm < desde);
  const resumo = resumir(posts);
  const resumoAnterior = resumir(anteriores);

  return {
    perfis,
    perfil,
    periodo,
    dias,
    posts,
    resumo,
    variacaoAlcance: anteriores.length ? variacao(resumo.alcance, resumoAnterior.alcance) : null,
    frases: gerarInsights(posts, anteriores, dias),
    formatos: porFormato(posts),
    dias_: porDia(posts),
    faixas: porFaixa(posts),
    melhores: melhoresPosts(posts, 3),
    mensal: alcancePorMes(todos, agora, 6),
    seguidores,
    perfilDe: new Map(perfis.map((p) => [p.id, p])),
  };
}

export function hrefPainel(base: string, atual: Busca, muda: Partial<Busca>) {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries({ ...atual, ...muda })) if (v) q.set(k, v);
  const s = q.toString();
  return `${base}${s ? `?${s}` : ""}`;
}
