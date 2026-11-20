import type { ArquivoCategoria, Pedido } from "@/db/schema";

export const PRAZO_HORAS = 24;
const HORA = 60 * 60 * 1000;

export const PEDIDO_TIPO_LABEL = {
  arte: "Preciso de uma arte",
  duvida: "Tenho uma dúvida",
  outro: "Outro assunto",
} as const;

export const PEDIDO_STATUS_LABEL = {
  aberto: "Recebido",
  respondido: "Respondido",
  em_andamento: "Em andamento",
  concluido: "Concluído",
} as const;

export const ARQUIVO_CATEGORIA_LABEL: Record<ArquivoCategoria, string> = {
  logo: "Logotipos",
  manual: "Manual da marca",
  fonte: "Fontes",
  arte_final: "Artes finais",
  contrato: "Contratos",
  outro: "Outros arquivos",
};

export const ARQUIVO_CATEGORIAS = Object.keys(ARQUIVO_CATEGORIA_LABEL) as ArquivoCategoria[];

export type PrazoPedido = {
  limite: Date;
  /** ms até o limite (negativo se passou). null quando já respondido */
  restanteMs: number | null;
  estado: "no_prazo" | "vencido" | "respondido_no_prazo" | "respondido_fora_do_prazo";
  frase: string;
};

/** Contador do compromisso de resposta em até 24h. */
export function prazoDoPedido(p: Pick<Pedido, "criadoEm" | "respondidoEm">, agora: Date): PrazoPedido {
  const limite = new Date(p.criadoEm.getTime() + PRAZO_HORAS * HORA);
  if (p.respondidoEm) {
    const noPrazo = p.respondidoEm.getTime() <= limite.getTime();
    return {
      limite,
      restanteMs: null,
      estado: noPrazo ? "respondido_no_prazo" : "respondido_fora_do_prazo",
      frase: "Já respondemos ✦",
    };
  }
  const restanteMs = limite.getTime() - agora.getTime();
  if (restanteMs < 0) {
    return { limite, restanteMs, estado: "vencido", frase: "Passamos do prazo de 24h — desculpa a demora, já estamos cuidando disso." };
  }
  const horas = Math.floor(restanteMs / HORA);
  const minutos = Math.floor((restanteMs % HORA) / 60000);
  const resto = horas > 0 ? `${horas}h${minutos > 0 ? ` ${minutos}min` : ""}` : `${Math.max(minutos, 1)} min`;
  return { limite, restanteMs, estado: "no_prazo", frase: `Respondemos em até ${PRAZO_HORAS}h — faltam ${resto}.` };
}
