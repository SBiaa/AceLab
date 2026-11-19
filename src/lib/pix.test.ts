import { describe, expect, it } from "vitest";
import { gerarPixCopiaCola } from "./pix";

describe("gerarPixCopiaCola", () => {
  const code = gerarPixCopiaCola({ chave: "teste@exemplo.com", nome: "Ace Ltda", cidade: "São Paulo", valorCentavos: 70000, txid: "ACE202611" });

  it("segue o formato do BR Code", () => {
    expect(code.startsWith("000201")).toBe(true);
    expect(code).toContain("br.gov.bcb.pix");
    expect(code).toContain("540570000".slice(0, 0) + "54" + "06" + "700.00");
    expect(code).toContain("5802BR");
  });

  it("tem CRC16 válido nos 4 últimos caracteres", () => {
    const body = code.slice(0, -4);
    let crc = 0xffff;
    for (const ch of body) {
      crc ^= ch.charCodeAt(0) << 8;
      for (let i = 0; i < 8; i++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
    }
    expect(code.slice(-4)).toBe(crc.toString(16).toUpperCase().padStart(4, "0"));
  });
});
