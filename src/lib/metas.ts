import type { MetaIndicador } from "@/db/schema";
import { formatNumero } from "@/lib/format";

type Def = { label: string; singular: string; plural: string; curto: string; curtoSingular: string };

/** Indicadores que podem virar meta, na linguagem do cliente. */
export const METAS_DEF: Record<MetaIndicador, Def> = {
  seguidores: { label: "Seguidores", singular: "seguidor", plural: "seguidores", curto: "seguidores", curtoSingular: "seguidor" },
  avaliacoes_google: { label: "Avaliações no Google", singular: "avaliação", plural: "avaliações", curto: "avaliações no Google", curtoSingular: "avaliação no Google" },
  cliques_whatsapp: { label: "Cliques no WhatsApp", singular: "clique", plural: "cliques", curto: "cliques no WhatsApp", curtoSingular: "clique no WhatsApp" },
  agendamentos: { label: "Agendamentos", singular: "agendamento", plural: "agendamentos", curto: "agendamentos", curtoSingular: "agendamento" },
  alcance: { label: "Pessoas alcançadas pelos posts", singular: "pessoa alcançada", plural: "pessoas alcançadas", curto: "pessoas alcançadas", curtoSingular: "pessoa alcançada" },
};

export const METAS_ORDEM = Object.keys(METAS_DEF) as MetaIndicador[];

export type MetaView = {
  indicador: MetaIndicador;
  label: string;
  alvo: number;
  realizado: number | null;
  /** 0 a 100 (limitado) */
  pct: number;
  batida: boolean;
  frase: string;
};

/** Uma frase de leitura para dono de negócio: "Faltam 6 avaliações no Google pra bater a meta". */
export function lerMeta(indicador: MetaIndicador, alvo: number, realizado: number | null): MetaView {
  const d = METAS_DEF[indicador];
  if (realizado === null) {
    return { indicador, label: d.label, alvo, realizado, pct: 0, batida: false, frase: "Ainda não temos o número deste mês." };
  }
  const batida = realizado >= alvo;
  const pct = alvo > 0 ? Math.min(100, Math.round((realizado / alvo) * 100)) : 100;
  let frase: string;
  if (batida) {
    const a_mais = realizado - alvo;
    frase = a_mais > 0 ? `Meta batida! ✦ Passamos em ${formatNumero(a_mais)}.` : "Meta batida! ✦";
  } else {
    const falta = alvo - realizado;
    frase = `${falta === 1 ? "Falta" : "Faltam"} ${formatNumero(falta)} ${falta === 1 ? d.curtoSingular : d.curto} pra bater a meta.`;
  }
  return { indicador, label: d.label, alvo, realizado, pct, batida, frase };
}
