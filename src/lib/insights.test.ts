import { describe, expect, it } from "vitest";
import { alcancePorMes, diaEHora, faixaDe, gerarInsights, melhoresPosts, porFormato, resumir, taxaEngajamento, variacao, type PostNumeros } from "./insights";

let n = 0;
function post(p: Partial<PostNumeros> & { em: string }): PostNumeros {
  return {
    id: String(++n),
    publicadoEm: new Date(p.em),
    formato: p.formato ?? "feed",
    tema: null,
    alcance: p.alcance ?? 0,
    visualizacoes: 0,
    curtidas: p.curtidas ?? 0,
    comentarios: p.comentarios ?? 0,
    salvamentos: p.salvamentos ?? 0,
    compartilhamentos: p.compartilhamentos ?? 0,
    seguidoresGanhos: 0,
  };
}

describe("insights", () => {
  it("taxa de engajamento = interações ÷ alcance", () => {
    expect(taxaEngajamento(post({ em: "2026-12-01T12:00:00-03:00", alcance: 200, curtidas: 10, comentarios: 5, salvamentos: 3, compartilhamentos: 2 }))).toBe(0.1);
    expect(taxaEngajamento(post({ em: "2026-12-01T12:00:00-03:00", curtidas: 10 }))).toBeNull();
  });

  it("lê dia e hora no fuso de São Paulo", () => {
    // 01:30 UTC de quarta = 22:30 de terça em SP
    expect(diaEHora(new Date("2026-12-02T01:30:00Z"))).toEqual({ dia: 2, hora: 22 });
    expect(faixaDe(22)).toBe("noite");
    expect(faixaDe(5)).toBe("madrugada");
    expect(faixaDe(6)).toBe("manha");
  });

  it("resumo ignora posts sem alcance na taxa", () => {
    const r = resumir([
      post({ em: "2026-12-01T10:00:00-03:00", alcance: 100, curtidas: 10 }),
      post({ em: "2026-12-02T10:00:00-03:00", alcance: 0, curtidas: 50 }),
    ]);
    expect(r.posts).toBe(2);
    expect(r.alcance).toBe(100);
    expect(r.interacoes).toBe(60);
    expect(r.taxa).toBe(0.1);
  });

  it("agrupa por formato ordenando pelo alcance médio", () => {
    const g = porFormato([
      post({ em: "2026-12-01T10:00:00-03:00", formato: "reels", alcance: 1000 }),
      post({ em: "2026-12-02T10:00:00-03:00", formato: "carrossel", alcance: 200 }),
      post({ em: "2026-12-03T10:00:00-03:00", formato: "reels", alcance: 600 }),
    ]);
    expect(g.map((x) => [x.grupo, x.alcanceMedio])).toEqual([
      ["reels", 800],
      ["carrossel", 200],
    ]);
  });

  it("melhores posts pela taxa", () => {
    const a = post({ em: "2026-12-01T10:00:00-03:00", alcance: 100, curtidas: 50 });
    const b = post({ em: "2026-12-01T10:00:00-03:00", alcance: 1000, curtidas: 50 });
    expect(melhoresPosts([b, a], 1)[0].id).toBe(a.id);
  });

  it("alcance por mês dos últimos meses", () => {
    const s = alcancePorMes([post({ em: "2026-11-15T10:00:00-03:00", alcance: 30 }), post({ em: "2026-12-01T01:00:00-03:00", alcance: 5 })], new Date("2026-12-11T12:00:00Z"), 3);
    expect(s).toEqual([
      { competencia: "2026-10-01", alcance: 0 },
      { competencia: "2026-11-01", alcance: 30 },
      { competencia: "2026-12-01", alcance: 5 },
    ]);
  });

  it("variação percentual", () => {
    expect(variacao(150, 100)).toBe(50);
    expect(variacao(10, 0)).toBeNull();
  });

  it("pede mais posts quando há poucos", () => {
    expect(gerarInsights([post({ em: "2026-12-01T10:00:00-03:00" })])[0]).toMatch(/pelo menos 3 posts/);
  });

  it("gera frases de formato, dia, horário e comparação", () => {
    const atuais = [
      post({ em: "2026-12-01T20:00:00-03:00", formato: "reels", alcance: 1000, curtidas: 100, salvamentos: 40 }), // terça noite
      post({ em: "2026-12-08T20:00:00-03:00", formato: "reels", alcance: 1200, curtidas: 120, salvamentos: 40 }), // terça noite
      post({ em: "2026-12-03T09:00:00-03:00", formato: "carrossel", alcance: 300, curtidas: 6 }), // quinta manhã
      post({ em: "2026-12-10T09:00:00-03:00", formato: "carrossel", alcance: 200, curtidas: 4 }), // quinta manhã
    ];
    const anteriores = [1, 2, 3].map((i) => post({ em: `2026-11-0${i}T10:00:00-03:00`, alcance: 450 }));
    const frases = gerarInsights(atuais, anteriores, 30).join("\n");
    expect(frases).toMatch(/Seus reels alcançaram 4,4× mais pessoas que seus carrosséis/);
    expect(frases).toMatch(/na terça engaja mais/);
    expect(frases).toMatch(/à noite \(18h–24h\) alcançaram em média 1\.100 pessoas/);
    expect(frases).toMatch(/salvando ou enviando/);
    expect(frases).toMatch(/alcançou 100% mais pessoas/);
  });
});
