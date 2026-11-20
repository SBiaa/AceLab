/**
 * Fase 4: pedidos (isolamento e prazo de 24h), arquivos da marca e linha do tempo.
 * Roda contra o branch "test" do Neon (TEST_DATABASE_URL).
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { inArray } from "drizzle-orm";
import { createDb } from "@/db";
import { arquivos, empresaUsuarios, empresas, entregas, pedidos, posts, usuarios } from "@/db/schema";
import { prazoDoPedido } from "@/lib/pedidos";
import { AcessoNegadoError, type Actor } from "./dal";
import { agruparArquivos, criarPedido, getLinhaDoTempo, listArquivos, listPedidos, montarLinhaDoTempo } from "./dal-fase4";

const url = process.env.TEST_DATABASE_URL;
const suite = url ? describe : describe.skip;

suite("pedidos, arquivos e linha do tempo (banco)", () => {
  const db = createDb(url ?? "postgresql://x:y@localhost/x");
  const tag = `fase4-${Date.now()}`;
  let a: Actor, b: Actor;
  let empA = "", empB = "";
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
    await db.insert(arquivos).values([
      { empresaId: empA, categoria: "logo", nome: "Logo A", url: "https://x.local/a.png" },
      { empresaId: empB, categoria: "manual", nome: "Manual B", url: "https://x.local/b.pdf" },
    ]);
    await db.insert(entregas).values([
      { empresaId: empA, data: "2026-05-10", titulo: "Atualizamos o Google de A" },
      { empresaId: empB, data: "2026-05-11", titulo: "Entrega secreta de B" },
    ]);
    await db.insert(posts).values([
      { empresaId: empA, status: "publicado", tipo: "feed", titulo: "Post A", dataPublicada: "2026-05-12" },
      { empresaId: empA, status: "rascunho", tipo: "feed", titulo: "Rascunho A", dataPrevista: "2026-05-13" },
    ]);
  });

  afterAll(async () => {
    await db.delete(empresas).where(inArray(empresas.id, [empA, empB].filter(Boolean)));
    if (userIds.length) await db.delete(usuarios).where(inArray(usuarios.id, userIds));
  });

  it("cliente abre pedido na própria empresa e o pedido guarda quem abriu", async () => {
    const p = await criarPedido(db, a, empA, { tipo: "arte", titulo: "Arte de sábado", descricao: null });
    expect(p.status).toBe("aberto");
    expect(p.usuarioId).toBe(a.id);
    expect((await listPedidos(db, a, empA)).map((x) => x.id)).toContain(p.id);
  });

  it("cliente A não abre pedido nem lista pedidos da empresa B", async () => {
    await expect(criarPedido(db, a, empB, { tipo: "outro", titulo: "Invasão", descricao: null })).rejects.toBeInstanceOf(AcessoNegadoError);
    await expect(listPedidos(db, a, empB)).rejects.toBeInstanceOf(AcessoNegadoError);
    const naoCriou = await db.select({ id: pedidos.id }).from(pedidos).where(inArray(pedidos.empresaId, [empB]));
    expect(naoCriou).toHaveLength(0);
  });

  it("cliente A não baixa arquivos nem vê linha do tempo da empresa B", async () => {
    await expect(listArquivos(db, a, empB)).rejects.toBeInstanceOf(AcessoNegadoError);
    await expect(getLinhaDoTempo(db, a, empB)).rejects.toBeInstanceOf(AcessoNegadoError);
    const proprios = await listArquivos(db, a, empA);
    expect(proprios.map((x) => x.nome)).toEqual(["Logo A"]);
  });

  it("linha do tempo mistura posts publicados e entregas, sem rascunhos, do mais novo ao mais antigo", async () => {
    const t = await getLinhaDoTempo(db, a, empA);
    expect(t.map((e) => e.titulo)).toEqual(["Post publicado: Post A", "Atualizamos o Google de A"]);
    expect(t.some((e) => e.titulo.includes("secreta"))).toBe(false);
  });
});

describe("prazo de 24h e montagem da linha do tempo", () => {
  const criado = new Date("2026-05-10T12:00:00Z");

  it("conta o tempo que falta", () => {
    const r = prazoDoPedido({ criadoEm: criado, respondidoEm: null }, new Date("2026-05-10T19:30:00Z"));
    expect(r.estado).toBe("no_prazo");
    expect(r.frase).toBe("Respondemos em até 24h — faltam 16h 30min.");
  });

  it("marca como vencido depois de 24h", () => {
    const r = prazoDoPedido({ criadoEm: criado, respondidoEm: null }, new Date("2026-05-11T12:00:01Z"));
    expect(r.estado).toBe("vencido");
  });

  it("resposta dentro e fora do prazo", () => {
    expect(prazoDoPedido({ criadoEm: criado, respondidoEm: new Date("2026-05-11T11:00:00Z") }, new Date()).estado).toBe("respondido_no_prazo");
    expect(prazoDoPedido({ criadoEm: criado, respondidoEm: new Date("2026-05-12T11:00:00Z") }, new Date()).estado).toBe("respondido_fora_do_prazo");
  });

  it("monta a linha do tempo ordenada e inclui pedido concluído", () => {
    const t = montarLinhaDoTempo(
      [{ id: "p1", titulo: "Promo", tipo: "reels", dataPublicada: "2026-05-02", link: null }],
      [{ id: "e1", data: "2026-05-20", titulo: "Entregamos 500 panfletos", descricao: null, link: null }],
      [{ id: "d1", titulo: "Arte de sábado", concluidoEm: new Date("2026-05-10T15:00:00Z"), resposta: "Pronto!" }]
    );
    expect(t.map((e) => e.origem)).toEqual(["entrega", "pedido", "post"]);
    expect(t[1].titulo).toBe("Pedido concluído: Arte de sábado");
  });

  it("agrupa arquivos por categoria na ordem do menu", () => {
    const g = agruparArquivos([
      { id: "1", categoria: "fonte" },
      { id: "2", categoria: "logo" },
    ] as never);
    expect(g.map((x) => x.categoria)).toEqual(["logo", "fonte"]);
  });
});
