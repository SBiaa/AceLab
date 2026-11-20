import { beforeAll, describe, expect, it } from "vitest";
import { cifrar, decifrar } from "./cripto";
import { buscarInsights, codigoDoLink, lerInsights, listarMidias, MetaApiError, type FetchFn } from "./meta";

const json = (corpo: unknown, status = 200) => new Response(JSON.stringify(corpo), { status });

describe("cripto do token", () => {
  beforeAll(() => {
    process.env.META_TOKEN_KEY = Buffer.alloc(32, 7).toString("base64");
  });
  it("cifra e decifra, e o texto cifrado não contém o token", () => {
    const c = cifrar("EAAB-token-secreto-123");
    expect(c).not.toContain("secreto");
    expect(decifrar(c)).toBe("EAAB-token-secreto-123");
  });
  it("cada cifragem é diferente e adulteração é detectada", () => {
    expect(cifrar("x")).not.toBe(cifrar("x"));
    const c = cifrar("abc");
    const partes = c.split(".");
    partes[3] = Buffer.from("zzz").toString("base64url");
    expect(() => decifrar(partes.join("."))).toThrow();
  });
  it("recusa chave de tamanho errado", () => {
    process.env.META_TOKEN_KEY = "curta";
    expect(() => cifrar("x")).toThrow(/32 bytes/);
    process.env.META_TOKEN_KEY = Buffer.alloc(32, 7).toString("base64");
  });
});

describe("codigoDoLink", () => {
  it("extrai o código de posts e reels", () => {
    expect(codigoDoLink("https://www.instagram.com/p/ABC_123-x/")).toBe("ABC_123-x");
    expect(codigoDoLink("https://instagram.com/reel/XyZ9/?igsh=1")).toBe("XyZ9");
    expect(codigoDoLink("https://www.instagram.com/padaria/p/QQ11/")).toBe("QQ11");
  });
  it("ignora o que não é post", () => {
    expect(codigoDoLink("https://www.instagram.com/padaria/")).toBeNull();
    expect(codigoDoLink(null)).toBeNull();
  });
});

describe("lerInsights", () => {
  it("converte métricas da Meta nas colunas nossas e ignora o desconhecido", () => {
    const m = lerInsights({
      data: [
        { name: "reach", values: [{ value: 120 }] },
        { name: "views", total_value: { value: 300 } },
        { name: "saved", values: [{ value: 4 }] },
        { name: "plays", values: [{ value: 9 }] },
        { name: "likes", values: [{ value: "x" }] },
      ],
    });
    expect(m).toEqual({ alcance: 120, visualizacoes: 300, salvamentos: 4 });
  });
});

describe("chamadas à API (fetch simulado)", () => {
  it("manda o token no cabeçalho, nunca na URL", async () => {
    const vistos: { url: string; auth: string | null }[] = [];
    const f: FetchFn = async (url, init) => {
      vistos.push({ url: String(url), auth: new Headers(init?.headers).get("authorization") });
      return json({ data: [] });
    };
    await listarMidias(f, "123456789", "TOKEN-SECRETO-ABCDEFGHIJ", 1000);
    expect(vistos[0].url).not.toContain("TOKEN");
    expect(vistos[0].auth).toBe("Bearer TOKEN-SECRETO-ABCDEFGHIJ");
  });

  it("segue a paginação só dentro da Graph API", async () => {
    const f: FetchFn = async (url) => {
      if (String(url).includes("since")) {
        return json({ data: [{ id: "1", permalink: "https://instagram.com/p/A/", media_product_type: "FEED" }], paging: { next: "https://evil.example.com/x" } });
      }
      return json({ data: [] });
    };
    await expect(listarMidias(f, "123456789", "TOKEN-SECRETO-ABCDEFGHIJ", 1)).rejects.toBeInstanceOf(MetaApiError);
  });

  it("erro 190 vira tokenInvalido", async () => {
    const f: FetchFn = async () => json({ error: { message: "expired", code: 190 } }, 400);
    await expect(buscarInsights(f, "m1", "FEED", "TOKEN-SECRETO-ABCDEFGHIJ")).rejects.toMatchObject({ tokenInvalido: true });
  });

  it("se a Meta recusa o conjunto, tenta métrica por métrica e guarda o que veio", async () => {
    const f: FetchFn = async (url) => {
      const metric = new URL(String(url)).searchParams.get("metric") ?? "";
      if (metric.includes(",")) return json({ error: { message: "metric not supported", code: 100 } }, 400);
      if (metric === "reach") return json({ data: [{ name: "reach", values: [{ value: 50 }] }] });
      if (metric === "likes") return json({ data: [{ name: "likes", values: [{ value: 7 }] }] });
      return json({ error: { message: "nope", code: 100 } }, 400);
    };
    expect(await buscarInsights(f, "m1", "REELS", "TOKEN-SECRETO-ABCDEFGHIJ")).toEqual({ alcance: 50, curtidas: 7 });
  });
});
