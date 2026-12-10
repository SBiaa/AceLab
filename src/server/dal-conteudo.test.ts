/**
 * Fase 2: isolamento de posts/campanhas/métricas entre clientes + cálculos (uso do plano, resumo do mês).
 * Roda contra o branch "test" do Neon (TEST_DATABASE_URL).
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { inArray } from "drizzle-orm";
import { createDb } from "@/db";
import { campanhaMetricas, campanhas, empresaUsuarios, empresas, postMetricas, posts, usuarios } from "@/db/schema";
import { AcessoNegadoError, usoDoMes, type Actor } from "./dal";
import { calcularResumo, getAlcancePorMes, getPost, listCampanhas, listPostsPublicados, mesAnterior, type PostComMetrica } from "./dal-conteudo";

const url = process.env.TEST_DATABASE_URL;
const suite = url ? describe : describe.skip;

suite("conteúdo: isolamento e cálculos", () => {
  const db = createDb(url ?? "postgresql://x:y@localhost/x");
  const tag = `conteudo-${Date.now()}`;
  const MES = "2026-03-01";
  let a: Actor, b: Actor;
  let empA = "", empB = "";
  let postA = "", postRascunhoA = "", postB = "", campB = "";
  const userIds: string[] = [];

  beforeAll(async () => {
    const mk = async (nome: string) => {
      const [u] = await db.insert(usuarios).values({ email: `${nome}.${tag}@teste.local`, papel: "cliente" }).returning();
      userIds.push(u.id);
      return { id: u.id, papel: "cliente" } as Actor;
    };
    a = await mk("a");
    b = await mk("b");
    const [ea] = await db.insert(empresas).values({ nome: `A ${tag}` }).returning();
    const [eb] = await db.insert(empresas).values({ nome: `B ${tag}` }).returning();
    empA = ea.id;
    empB = eb.id;
    await db.insert(empresaUsuarios).values([
      { empresaId: empA, usuarioId: a.id },
      { empresaId: empB, usuarioId: b.id },
    ]);
    const [pa] = await db.insert(posts).values({ empresaId: empA, tipo: "feed", status: "publicado", dataPublicada: "2026-03-10" }).returning();
    await db.insert(posts).values({ empresaId: empA, tipo: "carrossel", status: "publicado", dataPublicada: "2026-03-12" });
    await db.insert(posts).values({ empresaId: empA, tipo: "story", status: "publicado", dataPublicada: "2026-03-14" });
    const [pr] = await db.insert(posts).values({ empresaId: empA, tipo: "feed", status: "rascunho", dataPrevista: "2026-03-20" }).returning();
    const [pb] = await db.insert(posts).values({ empresaId: empB, tipo: "feed", status: "publicado", dataPublicada: "2026-03-11" }).returning();
    postA = pa.id;
    postRascunhoA = pr.id;
    postB = pb.id;
    // histórico: duas coletas; a tela deve mostrar a mais recente
    await db.insert(postMetricas).values({ postId: postA, alcance: 100, coletadoEm: new Date("2026-03-15T10:00:00Z") });
    await db.insert(postMetricas).values({ postId: postA, alcance: 250, coletadoEm: new Date("2026-03-22T10:00:00Z") });
    const [cb] = await db.insert(campanhas).values({ empresaId: empB, nome: "Camp B", status: "ativa" }).returning();
    campB = cb.id;
    await db.insert(campanhaMetricas).values({ campanhaId: campB, investidoCentavos: 8000, conversasWhatsapp: 40 });
  });

  afterAll(async () => {
    await db.delete(empresas).where(inArray(empresas.id, [empA, empB].filter(Boolean)));
    if (userIds.length) await db.delete(usuarios).where(inArray(usuarios.id, userIds));
  });

  it("cliente A não lista posts nem campanhas da empresa B", async () => {
    await expect(listPostsPublicados(db, a, empB, MES)).rejects.toBeInstanceOf(AcessoNegadoError);
    await expect(listCampanhas(db, a, empB)).rejects.toBeInstanceOf(AcessoNegadoError);
    await expect(usoDoMes(db, empB, MES).then(() => listPostsPublicados(db, a, empB, MES))).rejects.toBeInstanceOf(AcessoNegadoError);
  });

  it("cliente A não abre post da empresa B", async () => {
    await expect(getPost(db, a, postB)).rejects.toBeInstanceOf(AcessoNegadoError);
  });

  it("cliente só vê posts publicados (rascunho é negado)", async () => {
    await expect(getPost(db, a, postRascunhoA)).rejects.toBeInstanceOf(AcessoNegadoError);
    const lista = await listPostsPublicados(db, a, empA, MES);
    expect(lista.map((p) => p.id)).not.toContain(postRascunhoA);
    expect(lista).toHaveLength(3);
  });

  it("mostra a métrica mais recente (histórico preservado)", async () => {
    const p = await getPost(db, a, postA);
    expect(p?.metrica?.alcance).toBe(250);
  });

  it("uso do plano conta só publicados, agrupados por item", async () => {
    const uso = await usoDoMes(db, empA, MES);
    expect(uso.get("post_feed")).toBe(2); // feed + carrossel (rascunho não conta)
    expect(uso.get("story")).toBe(1);
    expect(uso.get("reels")).toBeUndefined();
  });

  it("alcance por mês: últimos meses em ordem, só publicados, com isolamento", async () => {
    const serie = await getAlcancePorMes(db, a, empA, "2026-04-01", 3);
    expect(serie.map((m) => m.competencia)).toEqual(["2026-02-01", "2026-03-01", "2026-04-01"]);
    expect(serie[1]).toEqual({ competencia: "2026-03-01", alcance: 250, posts: 3 });
    expect(serie[2].posts).toBe(0);
    await expect(getAlcancePorMes(db, a, empB, MES)).rejects.toBeInstanceOf(AcessoNegadoError);
  });

  it("cliente B enxerga a própria campanha com custo por resultado", async () => {
    const [c] = await listCampanhas(db, b, empB);
    expect(c.resultados).toBe(40);
    expect(c.custoPorResultadoCentavos).toBe(200); // R$ 80,00 / 40 = R$ 2,00
  });
});

describe("resumo do mês", () => {
  const post = (alcance: number | null, id = String(alcance)): PostComMetrica =>
    ({ id, titulo: id, metrica: alcance === null ? null : { alcance, coletadoEm: new Date("2026-03-20T00:00:00Z") } }) as unknown as PostComMetrica;

  it("soma o alcance, acha o melhor post e compara com o mês anterior", () => {
    const r = calcularResumo([post(100), post(300), post(null, "x")], [post(200)]);
    expect(r.totalAlcancado).toBe(400);
    expect(r.melhorPost?.id).toBe("300");
    expect(r.variacaoPct).toBe(100);
  });

  it("sem mês anterior não inventa comparação", () => {
    expect(calcularResumo([post(10)], []).variacaoPct).toBeNull();
  });

  it("calcula o mês anterior", () => {
    expect(mesAnterior("2026-01-01")).toBe("2025-12-01");
  });
});
