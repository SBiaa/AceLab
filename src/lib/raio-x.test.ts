import { describe, expect, it } from "vitest";
import { validarLinkGoogle } from "./google-link";
import { calcularRaioX, faixaDaNota, PERGUNTAS, PESO_TOTAL, prioridadesPorId } from "./raio-x";

describe("Raio-X", () => {
  const tudoSim = Object.fromEntries(PERGUNTAS.map((p) => [p.id, true]));

  it("os pesos somam o total e todas as perguntas têm prioridade", () => {
    expect(PESO_TOTAL).toBe(26);
    expect(PERGUNTAS.every((p) => p.prioridade.titulo && p.prioridade.acao)).toBe(true);
    expect(new Set(PERGUNTAS.map((p) => p.id)).size).toBe(PERGUNTAS.length);
  });

  it("tudo sim dá 10 e nenhuma prioridade", () => {
    const r = calcularRaioX(tudoSim);
    expect(r.nota).toBe(10);
    expect(r.notaX10).toBe(100);
    expect(r.prioridades).toEqual([]);
    expect(r.faixa).toBe("Presença forte");
  });

  it("tudo não dá 0 e as 3 prioridades são as de maior peso (desempate pela ordem)", () => {
    const r = calcularRaioX({});
    expect(r.nota).toBe(0);
    expect(r.prioridades.map((p) => p.id)).toEqual(["g_perfil", "g_avaliacoes", "i_frequencia"]);
  });

  it("calcula nota parcial e prioriza o que falta", () => {
    const r = calcularRaioX({ ...tudoSim, g_avaliacoes: false, i_frequencia: false, c_site: false });
    expect(r.notaX10).toBe(Math.round(((26 - 3 - 3 - 2) / 26) * 100)); // 69
    expect(r.prioridades.map((p) => p.id)).toEqual(["g_avaliacoes", "i_frequencia", "c_site"]);
  });

  it("converte ids guardados em texto e ignora ids de regras antigas", () => {
    expect(prioridadesPorId(["g_perfil", "id_que_nao_existe_mais"]).map((p) => p.id)).toEqual(["g_perfil"]);
  });

  it("faixas de nota", () => {
    expect(faixaDaNota(2)).toBe("Muito espaço para crescer");
    expect(faixaDaNota(5)).toBe("Presença em construção");
    expect(faixaDaNota(7)).toBe("Bom caminho");
  });
});

describe("link do Google do kit", () => {
  it("aceita formatos comuns e força https", () => {
    expect(validarLinkGoogle("https://g.page/r/abc123/review")).toEqual({ ok: true, url: "https://g.page/r/abc123/review" });
    expect(validarLinkGoogle("maps.app.goo.gl/xyz").ok).toBe(true);
    expect(validarLinkGoogle("https://search.google.com/local/writereview?placeid=ChIJ123").ok).toBe(true);
    const http = validarLinkGoogle("http://g.page/r/abc");
    expect(http.ok && http.url.startsWith("https://")).toBe(true);
  });

  it("recusa links que não são do Google ou que não são de perfil", () => {
    expect(validarLinkGoogle("https://site-estranho.com/g.page").ok).toBe(false);
    expect(validarLinkGoogle("https://g.page.evil.com/x").ok).toBe(false);
    expect(validarLinkGoogle("javascript:alert(1)").ok).toBe(false);
    expect(validarLinkGoogle("https://www.google.com/docs/abc").ok).toBe(false);
    expect(validarLinkGoogle("").ok).toBe(false);
  });
});
