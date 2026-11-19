import { describe, expect, it } from "vitest";
import { competenciaDe, formatBRL, formatDate, parseBRLToCentavos, vencimentoDaCompetencia } from "./format";

describe("format", () => {
  it("formata moeda e data em pt-BR", () => {
    expect(formatBRL(123456).replace(/\s/g, " ")).toBe("R$ 1.234,56");
    expect(formatDate("2026-11-05")).toBe("05/11/2026");
  });
  it("converte valores digitados", () => {
    expect(parseBRLToCentavos("R$ 1.234,56")).toBe(123456);
    expect(parseBRLToCentavos("700")).toBe(70000);
    expect(parseBRLToCentavos("abc")).toBeNull();
  });
  it("limita o vencimento ao último dia do mês", () => {
    expect(vencimentoDaCompetencia("2026-02-01", 31)).toBe("2026-02-28");
    expect(vencimentoDaCompetencia("2026-11-01", 10)).toBe("2026-11-10");
    expect(competenciaDe("2026-11-19")).toBe("2026-11-01");
  });
});
