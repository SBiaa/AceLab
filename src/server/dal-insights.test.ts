/**
 * Insights + acesso por ferramenta. Roda contra o branch "test" do Neon (TEST_DATABASE_URL).
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { eq, inArray } from "drizzle-orm";
import { createDb } from "@/db";
import { ferramentasAcesso, usuarios } from "@/db/schema";
import { podeUsar, niveisDoUsuario, salvarRegra } from "./acesso";
import { AcessoNegadoError, type Actor } from "./dal";
import {
  apagarPostInsights,
  atualizarPostInsights,
  criarPerfil,
  criarPostInsights,
  getPostInsights,
  InsightsInvalidoError,
  listPerfis,
  listPostsInsights,
  listSeguidores,
  registrarSeguidores,
  type DadosPost,
} from "./dal-insights";
import { ativarAssinaturaMembro, encerrarAssinaturasMembro, listMembros } from "./dal-membros";

const url = process.env.TEST_DATABASE_URL;
const suite = url ? describe : describe.skip;

suite("insights e acesso por ferramenta (banco)", () => {
  const db = createDb(url ?? "postgresql://x:y@localhost/x");
  const tag = `ins-${Date.now()}`;
  let ana: Actor, bia: Actor, admin: Actor;
  const ids: string[] = [];
  let perfilAna = "";
  let postAna = "";

  const dados = (perfilId: string, extra: Partial<DadosPost> = {}): DadosPost => ({
    perfilId,
    publicadoEm: new Date("2026-12-01T20:00:00-03:00"),
    formato: "reels",
    tema: "bastidores",
    link: null,
    alcance: 500,
    visualizacoes: 800,
    curtidas: 40,
    comentarios: 5,
    salvamentos: 8,
    compartilhamentos: 2,
    seguidoresGanhos: 3,
    ...extra,
  });

  beforeAll(async () => {
    const rows = await db
      .insert(usuarios)
      .values([
        { email: `ana.${tag}@teste.local`, papel: "lead" },
        { email: `bia.${tag}@teste.local`, papel: "lead" },
        { email: `adm.${tag}@teste.local`, papel: "admin" },
      ])
      .returning();
    [ana, bia, admin] = rows.map((u) => ({ id: u.id, papel: u.papel }));
    ids.push(...rows.map((u) => u.id));
  });

  afterAll(async () => {
    await db.delete(ferramentasAcesso).where(eq(ferramentasAcesso.chave, "insights_relatorio"));
    if (ids.length) await db.delete(usuarios).where(inArray(usuarios.id, ids));
  });

  it("cria perfil com seguidores e não deixa duplicar", async () => {
    const p = await criarPerfil(db, ana, { rede: "instagram", arroba: "@loja.ana", seguidores: 1200, hoje: "2026-12-11" });
    perfilAna = p.id;
    await expect(criarPerfil(db, ana, { rede: "instagram", arroba: "@LOJA.ana", seguidores: null, hoje: "2026-12-11" })).rejects.toBeInstanceOf(
      InsightsInvalidoError
    );
    await registrarSeguidores(db, ana, p.id, "2026-12-11", 1250); // mesmo dia substitui
    expect((await listSeguidores(db, ana, p.id)).map((s) => s.seguidores)).toEqual([1250]);
  });

  it("registra, edita e lista posts por período", async () => {
    postAna = (await criarPostInsights(db, ana, dados(perfilAna))).id;
    await criarPostInsights(db, ana, dados(perfilAna, { publicadoEm: new Date("2026-10-01T10:00:00-03:00") }));
    await atualizarPostInsights(db, ana, postAna, dados(perfilAna, { alcance: 900 }));
    const dez = await listPostsInsights(db, ana, { desde: new Date("2026-11-15T00:00:00-03:00") });
    expect(dez.map((p) => p.alcance)).toEqual([900]);
    expect(await listPostsInsights(db, ana)).toHaveLength(2);
  });

  it("isolamento: outra pessoa não lê nem mexe no que é da Ana", async () => {
    expect(await listPerfis(db, bia)).toEqual([]);
    expect(await listPostsInsights(db, bia)).toEqual([]);
    expect(await getPostInsights(db, bia, postAna)).toBeNull();
    await expect(criarPostInsights(db, bia, dados(perfilAna))).rejects.toBeInstanceOf(AcessoNegadoError);
    await expect(atualizarPostInsights(db, bia, postAna, dados(perfilAna))).rejects.toBeInstanceOf(AcessoNegadoError);
    await expect(apagarPostInsights(db, bia, postAna)).rejects.toBeInstanceOf(AcessoNegadoError);
    await expect(listSeguidores(db, bia, perfilAna)).rejects.toBeInstanceOf(AcessoNegadoError);
    // admin também não lê dados pessoais de Insights de outra pessoa
    expect(await getPostInsights(db, admin, postAna)).toBeNull();
  });

  it("regra do admin + assinatura de membro decidem o acesso", async () => {
    await salvarRegra(db, admin, "insights_relatorio", { niveis: ["assinante"], ativa: true });
    expect(await podeUsar(db, ana, "insights_relatorio")).toBe(false);
    expect(await podeUsar(db, ana, "insights")).toBe(true); // sem regra salva: padrão do catálogo

    await ativarAssinaturaMembro(db, admin, { usuarioId: ana.id, inicio: "2026-01-01", fim: null, valorCentavos: 2990, observacao: null, status: "ativa" });
    expect([...(await niveisDoUsuario(db, ana))].sort()).toEqual(["assinante", "membro"]);
    expect(await podeUsar(db, ana, "insights_relatorio")).toBe(true);
    expect((await listMembros(db, admin)).find((m) => m.id === ana.id)?.vigente).toBeTruthy();

    await encerrarAssinaturasMembro(db, admin, ana.id, "2025-12-31");
    expect(await podeUsar(db, ana, "insights_relatorio")).toBe(false);

    await expect(salvarRegra(db, ana, "insights", { niveis: [], ativa: true })).rejects.toThrow();
    await expect(listMembros(db, ana)).rejects.toBeInstanceOf(AcessoNegadoError);
  });
});
