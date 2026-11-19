/** Gera o "PIX copia e cola" (BR Code estático, padrão EMV do Banco Central). */

function tlv(id: string, value: string): string {
  return `${id}${String(value.length).padStart(2, "0")}${value}`;
}

function crc16(payload: string): string {
  let crc = 0xffff;
  for (let i = 0; i < payload.length; i++) {
    crc ^= payload.charCodeAt(i) << 8;
    for (let b = 0; b < 8; b++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

const semAcento = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^\x20-\x7e]/g, "");

export type PixInput = {
  chave: string;
  nome: string;
  cidade: string;
  valorCentavos?: number;
  /** identificador da transação (até 25 caracteres, só letras e números) */
  txid?: string;
};

export function gerarPixCopiaCola({ chave, nome, cidade, valorCentavos, txid }: PixInput): string {
  const conta = tlv("00", "br.gov.bcb.pix") + tlv("01", chave.trim());
  const id = (txid ?? "***").replace(/[^A-Za-z0-9]/g, "").slice(0, 25) || "***";
  let payload =
    tlv("00", "01") +
    tlv("26", conta) +
    tlv("52", "0000") +
    tlv("53", "986") +
    (valorCentavos && valorCentavos > 0 ? tlv("54", (valorCentavos / 100).toFixed(2)) : "") +
    tlv("58", "BR") +
    tlv("59", semAcento(nome).slice(0, 25) || "ACE") +
    tlv("60", semAcento(cidade).slice(0, 15) || "SAO PAULO") +
    tlv("62", tlv("05", id));
  payload += "6304";
  return payload + crc16(payload);
}

/** Usa as variáveis de ambiente PIX_*. Retorna null se não estiverem configuradas. */
export function pixDaAce(valorCentavos: number, txid?: string): string | null {
  const chave = process.env.PIX_CHAVE;
  const nome = process.env.PIX_NOME_RECEBEDOR;
  const cidade = process.env.PIX_CIDADE;
  if (!chave || !nome || !cidade) return null;
  return gerarPixCopiaCola({ chave, nome, cidade, valorCentavos, txid });
}
