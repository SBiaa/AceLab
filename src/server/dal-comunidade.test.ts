/**
 * Comunidade: moderação, votos, resultado agregado com amostra mínima e comentários.
 * Roda contra o branch "test" do Neon (TEST_DATABASE_URL).
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { inArray } from "drizzle-orm";
import { createDb } from "@/db";
import { usuarios } from "@/db/schema";
import { MIN_AMOSTRA } from "@/lib/comunidade-tags";
import { AcessoNegadoError, type Actor } from "./dal";
import {
  apagarComentario,
  arquivarTopico,
  comentar,
  ComunidadeInvalidoError,
  contarPendentesComunidade,
  criarTopico,
  getTopico,
  listComentarios,
  listTopicos,
  moderarComentario,
  moderarTopico,
  PerfilIncompletoError,
  resultadoTopico,
  salvarPerfil,
  votar,
  type DadosPerfil,
} from "./dal-comunidade";

const url = process.env.TEST_DATABASE_URL;
const suite = url ? describe : describe.skip;

const perfil = (over: Partial<DadosPerfil> = {}): DadosPerfil => ({
  apelido: "Loja",
  nomeNegocio: null,
  ramo: "moda",
  tempoMercado: "3_5",
  faturamento: "10_30k",
  canais: ["instagram"],
  uf: "SP",
  ...over,
});

suite("comunidade (banco)", () => {
  const db = createDb(url ?? "postgresql://x:y@localhost/x");
  const tag = `com-${Date.now()}`;
  const ids: string[] = [];
  let admin: Actor, autor: Actor, outro: Actor, semPerfil: Actor;
  const votantes: Actor[] = [];

  async function mk(papel: "admin" | "cliente" | "lead", nome: string): Promise<Actor> {
    const [u] = await db.insert(usuarios).values({ email: `${nome}.${tag}@teste.local`, papel }).returning();
    ids.push(u.id);
    return { id: u.id, papel };
  }

  beforeAll(async () => {
    admin = await mk("admin", "adm");
    autor = await mk("lead", "autor");
    outro = await mk("cliente", "outro");
    semPerfil = await mk("lead", "semperfil");
    await salvarPerfil(db, autor, perfil({ apelido: "Autora" }));
    await salvarPerfil(db, outro, perfil({ apelido: "Outro", ramo: "beleza", faturamento: "30_100k", canais: ["nuvemshop"] }));
    // 6 lojas de moda 10-30k e 1 de beleza para os recortes
    for (let i = 0; i < 6; i++) {
      const a = await mk("lead", `v${i}`);
      await salvarPerfil(db, a, perfil({ apelido: `V${i}`, canais: i < 2 ? ["nuvemshop", "instagram"] : ["instagram"] }));
      votantes.push(a);
    }
  });

  afterAll(async () => {
    if (ids.length) await db.delete(usuarios).where(inArray(usuarios.id, ids)); // cascata leva perfis, votos e tópicos
  });

  it("sem perfil não publica nem vota", async () => {
    await expect(
      criarTopico(db, semPerfil, { tipo: "relato", titulo: "x", texto: null, ramo: null, opcoes: [] })
    ).rejects.toBeInstanceOf(PerfilIncompletoError);
  });

  it("tópico de membro fica pendente, invisível aos outros, até o admin aprovar", async () => {
    const t = await criarTopico(db, autor, { tipo: "relato", titulo: `Regata bombando ${tag}`, texto: "Carnaval", ramo: "moda", opcoes: [] });
    expect(t.status).toBe("pendente");
    expect(await getTopico(db, outro, t.id)).toBeNull();
    expect(await getTopico(db, autor, t.id)).not.toBeNull();
    expect((await listTopicos(db, outro)).some((x) => x.id === t.id)).toBe(false);
    expect(await contarPendentesComunidade(db, admin)).toBeGreaterThanOrEqual(1);
    expect(await contarPendentesComunidade(db, outro)).toBe(0);

    await expect(moderarTopico(db, outro, t.id, { aprovar: true })).rejects.toBeInstanceOf(AcessoNegadoError);
    const ok = await moderarTopico(db, admin, t.id, { aprovar: true });
    expect(ok?.status).toBe("publicado");
    expect(await moderarTopico(db, admin, t.id, { aprovar: true })).toBeNull(); // clique duplo
    expect((await listTopicos(db, outro, { ramo: "moda" })).some((x) => x.id === t.id)).toBe(true);
    expect((await listTopicos(db, outro, { ramo: "beleza" })).some((x) => x.id === t.id)).toBe(false);
  });

  it("recusa guarda o motivo e não publica", async () => {
    const t = await criarTopico(db, autor, { tipo: "relato", titulo: `Spam ${tag}`, texto: null, ramo: null, opcoes: [] });
    const r = await moderarTopico(db, admin, t.id, { aprovar: false, motivo: "Fora do tema" });
    expect(r?.status).toBe("recusado");
    expect(r?.motivoRecusa).toBe("Fora do tema");
    expect(await getTopico(db, outro, t.id)).toBeNull();
  });

  it("enquete do admin já nasce publicada; voto é único e pode trocar; opção de outro tópico é rejeitada", async () => {
    await expect(
      criarTopico(db, admin, { tipo: "enquete", titulo: "x", texto: null, ramo: null, opcoes: ["só uma"] })
    ).rejects.toBeInstanceOf(ComunidadeInvalidoError);
    const e = await criarTopico(db, admin, { tipo: "enquete", titulo: `O que vende no carnaval ${tag}`, texto: null, ramo: null, opcoes: ["Regata", "Short", "Body"] });
    expect(e.status).toBe("publicado");
    const outra = await criarTopico(db, admin, { tipo: "enquete", titulo: `Outra ${tag}`, texto: null, ramo: null, opcoes: ["A", "B"] });
    const d = (await getTopico(db, autor, e.id))!;
    const dOutra = (await getTopico(db, autor, outra.id))!;
    const [regata, short] = d.opcoes;

    await expect(votar(db, autor, e.id, { opcaoId: dOutra.opcoes[0].id })).rejects.toBeInstanceOf(ComunidadeInvalidoError);
    await expect(votar(db, autor, e.id, { posicao: "concordo" })).rejects.toBeInstanceOf(ComunidadeInvalidoError);
    await expect(votar(db, semPerfil, e.id, { opcaoId: regata.id })).rejects.toBeInstanceOf(PerfilIncompletoError);

    await votar(db, autor, e.id, { opcaoId: regata.id });
    await votar(db, autor, e.id, { opcaoId: short.id });
    const depois = (await getTopico(db, autor, e.id))!;
    expect(depois.votos).toBe(1);
    expect(depois.meuVoto?.opcaoId).toBe(short.id);
  });

  it("resultado esconde percentuais abaixo da amostra mínima e filtra por tags", async () => {
    const t = await criarTopico(db, admin, { tipo: "relato", titulo: `Body vendendo ${tag}`, texto: null, ramo: "moda", opcoes: [] });
    // 4 votos: abaixo do mínimo
    for (const v of votantes.slice(0, MIN_AMOSTRA - 1)) await votar(db, v, t.id, { posicao: "concordo" });
    let r = (await resultadoTopico(db, outro, t.id))!;
    expect(r.total).toBe(MIN_AMOSTRA - 1);
    expect(r.suficiente).toBe(false);
    expect(r.contagens).toEqual({});

    for (const v of votantes.slice(MIN_AMOSTRA - 1)) await votar(db, v, t.id, { posicao: "discordo" });
    await votar(db, outro, t.id, { posicao: "neutro" });
    r = (await resultadoTopico(db, outro, t.id))!;
    expect(r.total).toBe(votantes.length + 1);
    expect(r.suficiente).toBe(true);
    expect(r.contagens.concordo).toBe(MIN_AMOSTRA - 1);

    // recorte de beleza tem 1 voto: não mostra
    r = (await resultadoTopico(db, admin, t.id, { ramo: "beleza" }))!;
    expect(r.total).toBe(1);
    expect(r.suficiente).toBe(false);

    // "parecidos comigo" para a autora = moda + 10-30k → os 6 votantes
    r = (await resultadoTopico(db, autor, t.id, { parecidos: true }))!;
    expect(r.aplicado.ramo).toBe("moda");
    expect(r.aplicado.faturamento).toBe("10_30k");
    expect(r.total).toBe(votantes.length);

    // canal: só 2 votantes + "outro" usam nuvemshop → 3, insuficiente
    r = (await resultadoTopico(db, autor, t.id, { canal: "nuvemshop" }))!;
    expect(r.total).toBe(3);
    expect(r.suficiente).toBe(false);
  });

  it("arquivar tira do feed e bloqueia voto", async () => {
    const t = await criarTopico(db, admin, { tipo: "relato", titulo: `Arquivar ${tag}`, texto: null, ramo: null, opcoes: [] });
    await expect(arquivarTopico(db, autor, t.id, true)).rejects.toBeInstanceOf(AcessoNegadoError);
    expect((await arquivarTopico(db, admin, t.id, true))?.status).toBe("arquivado");
    expect((await listTopicos(db, outro)).some((x) => x.id === t.id)).toBe(false);
    await expect(votar(db, outro, t.id, { posicao: "concordo" })).rejects.toBeInstanceOf(AcessoNegadoError);
  });

  it("comentário oculto some para membro e continua para o admin; só o autor ou admin apaga", async () => {
    const t = await criarTopico(db, admin, { tipo: "relato", titulo: `Comentários ${tag}`, texto: null, ramo: null, opcoes: [] });
    const c = await comentar(db, outro, t.id, "Na minha não, porque o público é outro.");
    await expect(comentar(db, semPerfil, t.id, "oi")).rejects.toBeInstanceOf(PerfilIncompletoError);
    expect((await listComentarios(db, autor, t.id)).map((x) => x.id)).toContain(c.id);

    await expect(moderarComentario(db, autor, c.id, "oculto")).rejects.toBeInstanceOf(AcessoNegadoError);
    await moderarComentario(db, admin, c.id, "oculto");
    expect((await listComentarios(db, autor, t.id)).map((x) => x.id)).not.toContain(c.id);
    expect((await listComentarios(db, admin, t.id)).map((x) => x.id)).toContain(c.id);

    await expect(apagarComentario(db, autor, c.id)).rejects.toBeInstanceOf(AcessoNegadoError);
    await apagarComentario(db, outro, c.id);
    expect((await listComentarios(db, admin, t.id)).map((x) => x.id)).not.toContain(c.id);
  });
});
