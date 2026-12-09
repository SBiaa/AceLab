/** Fase 6: conexão e sincronização do Instagram (API simulada; banco = branch "test" do Neon). */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { eq, inArray } from "drizzle-orm";
import { createDb } from "@/db";
import { conexoesMeta, empresas, indicadoresMes, postMetricas, posts, usuarios } from "@/db/schema";
import type { FetchFn } from "@/lib/meta";
import { AcessoNegadoError, type Actor } from "./dal";
import { conectarInstagram, desconectarInstagram, getConexao, sincronizarEmpresa, sincronizarTodas } from "./dal-meta";

const url = process.env.TEST_DATABASE_URL;
const suite = url ? describe : describe.skip;
const json = (corpo: unknown, status = 200) => new Response(JSON.stringify(corpo), { status });
const TOKEN = "EAAB-token-de-teste-1234567890";

/** Meta falsa: 1 post no feed (código AAA) com números, e conta com 321 seguidores. */
function metaFalsa(opts: { reach?: number; expirado?: boolean } = {}): FetchFn {
  return async (u) => {
    const s = String(u);
    if (opts.expirado) return json({ error: { message: "expired", code: 190 } }, 400);
    if (s.includes("/media")) {
      return json({ data: [{ id: "m-aaa", permalink: "https://www.instagram.com/p/AAA/", media_product_type: "FEED", timestamp: "2026-11-10T10:00:00+0000" }] });
    }
    if (s.includes("/insights")) {
      return json({ data: [{ name: "reach", values: [{ value: opts.reach ?? 100 }] }, { name: "likes", values: [{ value: 9 }] }] });
    }
    return json({ username: "padaria_teste", followers_count: 321 });
  };
}

suite("Instagram / Meta (banco)", () => {
  const db = createDb(url ?? "postgresql://x:y@localhost/x");
  const tag = `fase6-${Date.now()}`;
  let admin: Actor, cliente: Actor;
  let empId = "";
  let postId = "";
  const userIds: string[] = [];

  beforeAll(async () => {
    process.env.META_TOKEN_KEY = Buffer.alloc(32, 9).toString("base64");
    const mk = async (nome: string, papel: "admin" | "cliente") => {
      const [u] = await db.insert(usuarios).values({ email: `${nome}.${tag}@teste.local`, papel }).returning();
      userIds.push(u.id);
      return { id: u.id, papel } as Actor;
    };
    admin = await mk("admin", "admin");
    cliente = await mk("cliente", "cliente");
    const [e] = await db.insert(empresas).values({ nome: `Empresa ${tag}` }).returning();
    empId = e.id;
    const [p] = await db
      .insert(posts)
      .values({ empresaId: empId, titulo: "Post A", status: "publicado", link: "https://www.instagram.com/p/AAA/?igsh=zz", dataPublicada: "2026-11-10" })
      .returning();
    postId = p.id;
    await db.insert(posts).values({ empresaId: empId, titulo: "Sem match", status: "publicado", link: "https://www.instagram.com/p/ZZZ/" });
  });

  afterAll(async () => {
    await db.delete(empresas).where(eq(empresas.id, empId));
    await db.delete(usuarios).where(inArray(usuarios.id, userIds));
  });

  it("cliente não conecta, não sincroniza nem lê conexões", async () => {
    await expect(conectarInstagram(db, cliente, { empresaId: empId, igUserId: "17841400000", token: TOKEN }, metaFalsa())).rejects.toBeInstanceOf(AcessoNegadoError);
    await expect(sincronizarEmpresa(db, cliente, empId, { fetchFn: metaFalsa() })).rejects.toBeInstanceOf(AcessoNegadoError);
    await expect(getConexao(db, cliente, empId)).rejects.toBeInstanceOf(AcessoNegadoError);
  });

  it("não grava nada se a Meta recusa o token", async () => {
    await expect(conectarInstagram(db, admin, { empresaId: empId, igUserId: "17841400000", token: TOKEN }, metaFalsa({ expirado: true }))).rejects.toThrow();
    expect(await getConexao(db, admin, empId)).toBeNull();
  });

  it("conecta, guarda o token cifrado e nunca o devolve", async () => {
    const c = await conectarInstagram(db, admin, { empresaId: empId, igUserId: "17841400000", token: TOKEN }, metaFalsa());
    expect(c.igUsername).toBe("padaria_teste");
    expect(JSON.stringify(c)).not.toContain("token");
    const [linha] = await db.select().from(conexoesMeta).where(eq(conexoesMeta.empresaId, empId));
    expect(linha.tokenCifrado).not.toContain(TOKEN);
  });

  it("sincroniza: casa pelo link, grava métricas (fonte meta) e seguidores do mês", async () => {
    const r = await sincronizarEmpresa(db, admin, empId, { fetchFn: metaFalsa(), agora: new Date("2026-11-19T15:00:00Z") });
    expect(r).toMatchObject({ atualizados: 1, semMatch: 1, seguidores: 321 });
    const m = await db.select().from(postMetricas).where(eq(postMetricas.postId, postId));
    expect(m).toHaveLength(1);
    expect(m[0]).toMatchObject({ alcance: 100, curtidas: 9, fonte: "meta" });
    const [p] = await db.select().from(posts).where(eq(posts.id, postId));
    expect(p.metaMediaId).toBe("m-aaa");
    const [ind] = await db.select().from(indicadoresMes).where(eq(indicadoresMes.empresaId, empId));
    expect(ind).toMatchObject({ competencia: "2026-11-01", seguidores: 321 });
  });

  it("rodar de novo sem mudança não duplica; com mudança cria registro novo (histórico)", async () => {
    await sincronizarEmpresa(db, admin, empId, { fetchFn: metaFalsa(), agora: new Date("2026-11-20T15:00:00Z") });
    expect(await db.select().from(postMetricas).where(eq(postMetricas.postId, postId))).toHaveLength(1);
    await sincronizarEmpresa(db, admin, empId, { fetchFn: metaFalsa({ reach: 180 }), agora: new Date("2026-11-21T15:00:00Z") });
    expect(await db.select().from(postMetricas).where(eq(postMetricas.postId, postId))).toHaveLength(2);
  });

  it("falha passageira (Meta fora do ar) NÃO desliga a conexão; a coleta seguinte tenta de novo", async () => {
    const fora: FetchFn = async () => json({ error: { message: "Service unavailable", code: 2 } }, 503);
    await expect(sincronizarEmpresa(db, admin, empId, { fetchFn: fora })).rejects.toThrow(/temporária/);
    const c = await getConexao(db, admin, empId);
    expect(c?.status).toBe("ativa");
    expect(c?.ultimoErro).toMatch(/temporária/);
    const r = await sincronizarEmpresa(db, admin, empId, { fetchFn: metaFalsa({ reach: 400 }) });
    expect(r.atualizados).toBe(1);
    expect((await getConexao(db, admin, empId))?.ultimoErro).toBeNull();
  });

  it("token expirado marca a conexão com erro e avisa", async () => {
    await expect(sincronizarEmpresa(db, admin, empId, { fetchFn: metaFalsa({ expirado: true }) })).rejects.toThrow(/expirado/);
    const c = await getConexao(db, admin, empId);
    expect(c?.status).toBe("erro");
  });

  it("coleta agendada: isola erro por empresa e pula conexões já com problema", async () => {
    await conectarInstagram(db, admin, { empresaId: empId, igUserId: "17841400000", token: TOKEN }, metaFalsa());
    const r1 = (await sincronizarTodas(db, { fetchFn: metaFalsa({ reach: 250 }) })).find((x) => x.empresaId === empId);
    expect(r1).toMatchObject({ ok: true, atualizados: 1 });
    const r2 = (await sincronizarTodas(db, { fetchFn: metaFalsa({ expirado: true }) })).find((x) => x.empresaId === empId);
    expect(r2?.ok).toBe(false);
    // já está com erro: a próxima rodada não tenta de novo até trocarem o token
    expect((await sincronizarTodas(db, { fetchFn: metaFalsa() })).find((x) => x.empresaId === empId)).toBeUndefined();
  });

  it("desconectar apaga a conexão (e o token)", async () => {
    await desconectarInstagram(db, admin, empId);
    expect(await getConexao(db, admin, empId)).toBeNull();
  });
});
