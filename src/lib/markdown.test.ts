import { describe, expect, it } from "vitest";
import { hrefSeguro, parseInline, parseMarkdown, slugify, tempoDeLeitura, textoPuro } from "./markdown";

describe("parseInline", () => {
  it("reconhece negrito, itálico, código e link", () => {
    expect(parseInline("a **b** *c* `d` [e](https://x.com)")).toEqual([
      { t: "texto", v: "a " },
      { t: "negrito", filhos: [{ t: "texto", v: "b" }] },
      { t: "texto", v: " " },
      { t: "italico", filhos: [{ t: "texto", v: "c" }] },
      { t: "texto", v: " " },
      { t: "codigo", v: "d" },
      { t: "texto", v: " " },
      { t: "link", href: "https://x.com", filhos: [{ t: "texto", v: "e" }] },
    ]);
  });

  it("descarta links perigosos mas mantém o texto", () => {
    expect(parseInline("[clique](javascript:alert(1))")).toEqual([
      { t: "texto", v: "clique" },
      { t: "texto", v: ")" },
    ]);
    expect(parseInline("[x](data:text/html,oi)")).toEqual([{ t: "texto", v: "x" }]);
  });

  it("quebra de linha vira quebra", () => {
    expect(parseInline("a\nb")).toEqual([{ t: "texto", v: "a" }, { t: "quebra" }, { t: "texto", v: "b" }]);
  });
});

describe("parseMarkdown", () => {
  it("monta títulos, parágrafos, listas, citação, imagem e divisória", () => {
    const blocos = parseMarkdown(
      ["# Um", "### Dois", "", "Texto", "continua", "", "- a", "- b", "", "1. x", "2. y", "", "> citação", "", "![capa](https://i.com/a.png)", "", "---"].join("\n"),
    );
    expect(blocos.map((b) => b.t)).toEqual(["titulo", "titulo", "paragrafo", "lista", "lista", "citacao", "imagem", "divisoria"]);
    expect(blocos[0]).toMatchObject({ nivel: 2 });
    expect(blocos[1]).toMatchObject({ nivel: 3 });
    expect(blocos[3]).toMatchObject({ ordenada: false, itens: [[{ t: "texto", v: "a" }], [{ t: "texto", v: "b" }]] });
    expect(blocos[4]).toMatchObject({ ordenada: true });
    expect(blocos[6]).toEqual({ t: "imagem", src: "https://i.com/a.png", alt: "capa" });
  });

  it("ignora imagem com endereço inválido", () => {
    expect(parseMarkdown("![x](javascript:1)")).toEqual([]);
  });

  it("aceita \\r\\n do Windows", () => {
    expect(parseMarkdown("a\r\n\r\nb").map((b) => b.t)).toEqual(["paragrafo", "paragrafo"]);
  });
});

describe("utilitários", () => {
  it("hrefSeguro", () => {
    expect(hrefSeguro("/blog")).toBe("/blog");
    expect(hrefSeguro("//evil.com")).toBeNull();
    expect(hrefSeguro("mailto:a@b.c")).toBe("mailto:a@b.c");
  });

  it("slugify tira acento e símbolos", () => {
    expect(slugify("Como vender MAIS no Google? (2027)")).toBe("como-vender-mais-no-google-2027");
    expect(slugify("Ação & Promoção")).toBe("acao-promocao");
  });

  it("textoPuro e tempo de leitura", () => {
    expect(textoPuro("## Oi **você** [link](https://a.b)")).toBe("Oi você link");
    expect(tempoDeLeitura("palavra ".repeat(600))).toBe(3);
    expect(tempoDeLeitura("")).toBe(1);
  });
});
