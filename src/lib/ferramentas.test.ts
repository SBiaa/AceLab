import { describe, expect, it } from "vitest";
import { assinaturaVigente, FERRAMENTAS, getFerramenta, liberada, niveisDe, quemPode, regraDe } from "./ferramentas";

const hoje = "2026-12-11";
const ativa = { status: "ativa", inicio: "2026-12-01", fim: null };

describe("ferramentas e níveis", () => {
  it("chaves do catálogo são únicas e sub-recursos apontam para uma ferramenta que existe", () => {
    const chaves = FERRAMENTAS.map((f) => f.chave);
    expect(new Set(chaves).size).toBe(chaves.length);
    for (const f of FERRAMENTAS) if ("dentroDe" in f) expect(getFerramenta(f.dentroDe)).toBeTruthy();
  });

  it("assinatura vale só dentro do período e com status ativa/teste", () => {
    expect(assinaturaVigente(ativa, hoje)).toBe(true);
    expect(assinaturaVigente({ ...ativa, inicio: "2026-12-12" }, hoje)).toBe(false);
    expect(assinaturaVigente({ ...ativa, fim: "2026-12-10" }, hoje)).toBe(false);
    expect(assinaturaVigente({ ...ativa, fim: hoje }, hoje)).toBe(true);
    expect(assinaturaVigente({ ...ativa, status: "teste" }, hoje)).toBe(true);
    expect(assinaturaVigente({ ...ativa, status: "encerrada" }, hoje)).toBe(false);
  });

  it("níveis por papel e assinatura", () => {
    expect([...niveisDe("lead", [], hoje)]).toEqual(["membro"]);
    expect([...niveisDe("lead", [ativa], hoje)].sort()).toEqual(["assinante", "membro"]);
    expect([...niveisDe("cliente", [], hoje)].sort()).toEqual(["cliente", "membro"]);
    expect(niveisDe("admin", [], hoje).size).toBe(3);
  });

  it("liberada: admin sempre, desligada ninguém, senão basta um nível", () => {
    const soAssinante = { niveis: ["assinante" as const], ativa: true };
    expect(liberada(soAssinante, "lead", niveisDe("lead", [], hoje))).toBe(false);
    expect(liberada(soAssinante, "lead", niveisDe("lead", [ativa], hoje))).toBe(true);
    expect(liberada(soAssinante, "cliente", niveisDe("cliente", [], hoje))).toBe(false);
    expect(liberada({ ...soAssinante, ativa: false }, "lead", niveisDe("lead", [ativa], hoje))).toBe(false);
    expect(liberada({ niveis: [], ativa: false }, "admin", niveisDe("admin", []))).toBe(true);
  });

  it("regra salva vence o padrão do catálogo", () => {
    const f = getFerramenta("insights")!;
    expect(regraDe(f)).toEqual({ niveis: ["membro"], ativa: true });
    expect(regraDe(f, { niveis: ["assinante"], ativa: true })).toEqual({ niveis: ["assinante"], ativa: true });
  });

  it("frase de quem pode usar", () => {
    expect(quemPode({ niveis: ["assinante"], ativa: true })).toBe("Esta ferramenta é exclusiva para assinantes.");
    expect(quemPode({ niveis: ["assinante", "cliente"], ativa: true })).toBe("Esta ferramenta é para assinantes e clientes.");
    expect(quemPode({ niveis: ["membro"], ativa: false })).toMatch(/não está disponível/);
  });
});
