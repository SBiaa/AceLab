import { formatBRL, formatNumero } from "@/lib/format";
import type { CampanhaView } from "@/server/dal-conteudo";

/** Resultado em linguagem de dono: "38 conversas no WhatsApp, cada uma custou R$ 2,10". */
export function frasesDeResultado(c: CampanhaView): string[] {
  const m = c.metrica;
  if (!m) return [];
  const partes: string[] = [];
  const custo = c.custoPorResultadoCentavos !== null ? `, cada uma custou ${formatBRL(c.custoPorResultadoCentavos)}` : "";
  if (m.conversasWhatsapp > 0) {
    partes.push(`${formatNumero(m.conversasWhatsapp)} ${m.conversasWhatsapp === 1 ? "conversa" : "conversas"} no WhatsApp${m.leads === 0 ? custo : ""}`);
  }
  if (m.leads > 0) partes.push(`${formatNumero(m.leads)} ${m.leads === 1 ? "contato recebido" : "contatos recebidos"}${custo}`);
  return partes;
}
