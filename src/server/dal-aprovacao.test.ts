/**
 * Fase 3: aprovação (isolamento + trilha de auditoria), metas e relatório.
 * Roda contra o branch "test" do Neon (TEST_DATABASE_URL).
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { eq, inArray } from "drizzle-orm";
import { createDb } from "@/db";
import { empresaUsuarios, empresas, indicadoresMes, metas, postComentarios, posts, usuarios } from "@/db/schema";
import { lerMeta } from "@/lib/metas";
import { AcessoNegadoError, type Actor } from "./dal";
import {
  agruparPorSemana,
  desfazerResposta,
  getHistoricoDoPost,
  getMetasDoMes,
  getRelatorio,
  inicioDaSemana,
  listPostsParaAprovar,
  listProximosPosts,
  responderPost,
} from "./dal-aprovacao";

const url = process.env.TEST_DATABASE_URL;
const suite = url ? describe : describe.skip;

suite("aprovação, metas e relatório (banco)", () => {
  const db = createDb(url ?? "postgresql://x:y@localhost/x");
  const tag = `aprov-${Date.now()}`;
  const MES = "2026-04-01";
  let a: Actor, b: Actor;
  let empA = "", empB = "";
  let postA1 = "", postA2 = "", postA3 = "", postB = "";
  const userIds: string[] = [];

  beforeAll(async () => {
    const mk = async (nome: string) => {
      const [u] = await db.insert(usuarios).values({ email: `${nome}.${tag}@teste.local`, papel: "cliente", name: nome }).returning();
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
    const novo = async (empresaId: string, status: "aguardando_aprovacao" | "rascunho", data: string) =>
      (await db.insert(posts).values({ empresaId, status, dataPrevista: data }).returning())[0].id;
    postA1 = await novo(empA, "aguardando_aprovacao", "2026-04-07");
    postA2 = await novo(empA, "aguardando_aprovacao", "2026-04-09");
    postA3 = await novo(empA, "rascunho", "2026-04-10");
    postB = await novo(empB, "aguardando_aprovacao", "2026-04-08");
    await db.insert(metas).values({ empresaId: empB, competencia: MES, indicador: "avaliacoes_google", alvo: 20 });
    await db.insert(indicadoresMes).values({ empresaId: empB, competencia: MES, avaliacoesGoogle: 14 });
  });

  afterAll(async () => {
    await db.delete(empresas).where(inArray(empresas.id, [empA, empB].filter(Boolean)));
    if (userIds.length) await db.delete(usuarios).where(inArray(usuarios.id, userIds));
  });

  it("cliente A só vê para aprovar os posts aguardando da própria empresa", async () => {
    const lista = await listPostsParaAprovar(db, a, empA);
    expect(lista.map((p) => p.id).sort()).toEqual([postA1, postA2].sort());
    await expect(listPostsParaAprovar(db, a, empB)).rejects.toBeInstanceOf(AcessoNegadoError);
  });

  it("cliente A não consegue aprovar nem pedir ajuste em post da empresa B", async () => {
    await expect(responderPost(db, a, postB, "aprovou", null)).rejects.toBeInstanceOf(AcessoNegadoError);
    await expect(responderPost(db, a, postB, "pediu_ajuste", "x")).rejects.toBeInstanceOf(AcessoNegadoError);
    const [p] = await db.select().from(posts).where(eq(posts.id, postB));
    expect(p.status).toBe("aguardando_aprovacao"); // nada mudou
    await expect(getHistoricoDoPost(db, a, postB)).rejects.toBeInstanceOf(AcessoNegadoError);
  });

  it("aprovar muda o status e registra quem e quando", async () => {
    const r = await responderPost(db, a, postA1, "aprovou", null);
    expect(r.ok).toBe(true);
    const [p] = await db.select().from(posts).where(eq(posts.id, postA1));
    expect(p.status).toBe("aprovado");
    const hist = await getHistoricoDoPost(db, a, postA1);
    expect(hist).toHaveLength(1);
    expect(hist[0].acao).toBe("aprovou");
    expect(hist[0].autor).toBeTruthy();
    const [c] = await db.select().from(postComentarios).where(eq(postComentarios.postId, postA1));
    expect(c.usuarioId).toBe(a.id);
    expect(c.criadoEm).toBeInstanceOf(Date);
  });

  it("segunda resposta ao mesmo post é recusada (sem duplicar)", async () => {
    const r = await responderPost(db, a, postA1, "aprovou", null);
    expect(r).toEqual({ ok: false, motivo: "ja_respondido" });
    expect(await getHistoricoDoPost(db, a, postA1)).toHaveLength(1);
  });

  it("pedir ajuste exige o texto e guarda a mensagem", async () => {
    expect(await responderPost(db, a, postA2, "pediu_ajuste", "  ")).toEqual({ ok: false, motivo: "texto_obrigatorio" });
    const r = await responderPost(db, a, postA2, "pediu_ajuste", "Trocar a foto");
    expect(r.ok).toBe(true);
    const [p] = await db.select().from(posts).where(eq(posts.id, postA2));
    expect(p.status).toBe("ajuste_pedido");
    expect((await getHistoricoDoPost(db, a, postA2))[0].texto).toBe("Trocar a foto");
  });

  it("rascunho não pode ser aprovado pelo cliente", async () => {
    expect(await responderPost(db, a, postA3, "aprovou", null)).toEqual({ ok: false, motivo: "ja_respondido" });
  });

  it("desfazer devolve o post para aprovação e apaga a resposta", async () => {
    await expect(desfazerResposta(db, b, postA1)).rejects.toBeInstanceOf(AcessoNegadoError);
    const r = await desfazerResposta(db, a, postA1);
    expect(r).toEqual({ ok: true, empresaId: empA });
    const [p] = await db.select().from(posts).where(eq(posts.id, postA1));
    expect(p.status).toBe("aguardando_aprovacao");
    expect(await getHistoricoDoPost(db, a, postA1)).toHaveLength(0);
    // nada para desfazer de novo
    expect(await desfazerResposta(db, a, postA1)).toEqual({ ok: false, motivo: "fora_da_janela" });
  });

  it("desfazer não vale depois da janela nem se a Ace já agendou", async () => {
    expect((await responderPost(db, a, postA1, "aprovou", null)).ok).toBe(true);
    const depois = new Date(Date.now() + 16 * 60_000);
    expect(await desfazerResposta(db, a, postA1, depois)).toEqual({ ok: false, motivo: "fora_da_janela" });
    await db.update(posts).set({ status: "agendado" }).where(eq(posts.id, postA1));
    expect(await desfazerResposta(db, a, postA1)).toEqual({ ok: false, motivo: "fora_da_janela" });
  });

  it("agenda mostra só aprovados/agendados da própria empresa, a partir da data", async () => {
    const prox = await listProximosPosts(db, a, empA, "2026-04-01");
    expect(prox.map((p) => p.id)).toEqual([postA1]);
    expect(await listProximosPosts(db, a, empA, "2026-05-01")).toHaveLength(0);
    await expect(listProximosPosts(db, a, empB, "2026-04-01")).rejects.toBeInstanceOf(AcessoNegadoError);
  });

  it("metas e relatório respeitam o isolamento", async () => {
    await expect(getMetasDoMes(db, a, empB, MES)).rejects.toBeInstanceOf(AcessoNegadoError);
    await expect(getRelatorio(db, a, empB, MES)).rejects.toBeInstanceOf(AcessoNegadoError);
    const metasB = await getMetasDoMes(db, b, empB, MES);
    expect(metasB[0].realizado).toBe(14);
    expect(metasB[0].frase).toBe("Faltam 6 avaliações no Google pra bater a meta.");
    const rel = await getRelatorio(db, b, empB, MES);
    expect(rel.metas).toHaveLength(1);
  });
});

describe("lerMeta e semanas", () => {
  it("escreve a frase de leitura em linguagem simples", () => {
    expect(lerMeta("avaliacoes_google", 20, 14).frase).toBe("Faltam 6 avaliações no Google pra bater a meta.");
    expect(lerMeta("avaliacoes_google", 20, 19).frase).toBe("Falta 1 avaliação no Google pra bater a meta.");
    expect(lerMeta("seguidores", 100, 100).frase).toBe("Meta batida! ✦");
    expect(lerMeta("seguidores", 100, 130).frase).toBe("Meta batida! ✦ Passamos em 30.");
    expect(lerMeta("agendamentos", 10, null).frase).toBe("Ainda não temos o número deste mês.");
    expect(lerMeta("seguidores", 100, 50).pct).toBe(50);
  });

  it("agrupa posts por semana (segunda a domingo)", () => {
    expect(inicioDaSemana("2026-04-07")).toBe("2026-04-06"); // terça -> segunda
    expect(inicioDaSemana("2026-04-12")).toBe("2026-04-06"); // domingo
    const mk = (d: string | null) => ({ id: d ?? "x", dataPrevista: d }) as never;
    const sem = agruparPorSemana([mk("2026-04-13"), mk("2026-04-07"), mk(null), mk("2026-04-08")]);
    expect(sem.map((s) => s.inicio)).toEqual(["2026-04-06", "2026-04-13", null]);
    expect(sem[0].posts).toHaveLength(2);
  });
});
