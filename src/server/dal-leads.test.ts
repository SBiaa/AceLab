/**
 * Fase 5: leads, Raio-X, Kit e conversão. Roda contra o branch "test" do Neon (TEST_DATABASE_URL).
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { eq, inArray } from "drizzle-orm";
import { createDb } from "@/db";
import { empresaUsuarios, empresas, leads, limitesUso, usuarios } from "@/db/schema";
import { chaveDeLimite, consumirCota } from "@/lib/limites";
import { AcessoNegadoError, assertEmpresaAcesso, type Actor } from "./dal";
import {
  atualizarStatusLead,
  contarLeadsNovos,
  criarKit,
  garantirUsuario,
  getKit,
  getRaioX,
  listKits,
  listLeadsAdmin,
  listRaioX,
  registrarLead,
  salvarRaioX,
  virarCliente,
} from "./dal-leads";

const url = process.env.TEST_DATABASE_URL;
const suite = url ? describe : describe.skip;

suite("leads, Raio-X e kit (banco)", () => {
  const db = createDb(url ?? "postgresql://x:y@localhost/x");
  const tag = `leads-${Date.now()}`;
  const emails = [`l1.${tag}@teste.local`, `l2.${tag}@teste.local`, `adm.${tag}@teste.local`, `cli.${tag}@teste.local`];
  let l1: Actor, l2: Actor, admin: Actor;
  let lead1Id = "", empId = "", rxId = "", kitId = "";
  const userIds: string[] = [];
  const chaves: string[] = [];

  beforeAll(async () => {
    const u1 = await garantirUsuario(db, { nome: "Lead Um", email: emails[0], telefone: "11900000001" });
    const u2 = await garantirUsuario(db, { nome: "Lead Dois", email: emails[1], telefone: "11900000002" });
    const [a] = await db.insert(usuarios).values({ email: emails[2], papel: "admin" }).returning();
    userIds.push(u1.id, u2.id, a.id);
    l1 = { id: u1.id, papel: "lead" };
    l2 = { id: u2.id, papel: "lead" };
    admin = { id: a.id, papel: "admin" };
    lead1Id = (await registrarLead(db, u1, "raio_x"))!.id;
    await registrarLead(db, u2, "cadastro");
    const [e] = await db.insert(empresas).values({ nome: `Emp ${tag}` }).returning();
    empId = e.id;
    const rx = await salvarRaioX(db, l1.id, { nomeNegocio: "Padaria Um", segmento: null, instagram: null, googleUrl: null, whatsapp: null }, { g_perfil: true });
    rxId = rx.id;
    kitId = (await criarKit(db, l1, "Padaria Um", "https://g.page/r/abc/review")).id;
  });

  afterAll(async () => {
    await db.delete(empresas).where(eq(empresas.id, empId));
    if (userIds.length) await db.delete(usuarios).where(inArray(usuarios.id, userIds));
    for (const c of chaves) await db.delete(limitesUso).where(eq(limitesUso.chave, c));
  });

  it("cadastro cria lead uma vez só e não rebaixa nem promove quem já existe", async () => {
    const de_novo = await garantirUsuario(db, { nome: "Outro Nome", email: emails[0].toUpperCase(), telefone: "11911111111" });
    expect(de_novo.id).toBe(l1.id);
    expect(de_novo.name).toBe("Lead Um"); // não sobrescreve
    const admExistente = await garantirUsuario(db, { nome: "X", email: emails[2], telefone: "11922222222" });
    expect(admExistente.papel).toBe("admin"); // continua admin
    expect(await registrarLead(db, admExistente, "cadastro")).toBeNull(); // admin não vira lead
    const l = await registrarLead(db, de_novo, "cadastro");
    expect(l?.id).toBe(lead1Id); // não duplica
    expect(l?.consentimentoVersao).toBeTruthy();
  });

  it("lead 2 não abre Raio-X nem kit do lead 1 (e vice-versa na listagem)", async () => {
    await expect(getRaioX(db, l2, rxId)).rejects.toBeInstanceOf(AcessoNegadoError);
    await expect(getKit(db, l2, kitId)).rejects.toBeInstanceOf(AcessoNegadoError);
    expect(await listRaioX(db, l2)).toHaveLength(0);
    expect(await listKits(db, l2)).toHaveLength(0);
    expect((await getRaioX(db, l1, rxId))?.notaX10).toBe(12); // 3 de 26
    expect((await getKit(db, admin, kitId))?.id).toBe(kitId);
  });

  it("lead não acessa nenhuma empresa nem o painel de leads", async () => {
    await expect(assertEmpresaAcesso(db, l1, empId)).rejects.toBeInstanceOf(AcessoNegadoError);
    await expect(listLeadsAdmin(db, l1)).rejects.toBeInstanceOf(AcessoNegadoError);
    await expect(contarLeadsNovos(db, l1)).rejects.toBeInstanceOf(AcessoNegadoError);
    await expect(virarCliente(db, l1, lead1Id, empId)).rejects.toBeInstanceOf(AcessoNegadoError);
    await expect(atualizarStatusLead(db, l1, lead1Id, "contatado")).rejects.toBeInstanceOf(AcessoNegadoError);
  });

  it("admin marca como contatado e depois converte: o MESMO login passa a ver a empresa", async () => {
    await atualizarStatusLead(db, admin, lead1Id, "contatado");
    const lista = await listLeadsAdmin(db, admin);
    const meu = lista.find((x) => x.lead.id === lead1Id)!;
    expect(meu.lead.status).toBe("contatado");
    expect(meu.ultimoRaioX?.notaX10).toBe(12);
    expect(meu.kits).toBe(1);

    await expect(assertEmpresaAcesso(db, l1, empId)).rejects.toBeInstanceOf(AcessoNegadoError); // antes
    const r = await virarCliente(db, admin, lead1Id, empId);
    expect(r?.email).toBe(emails[0]);
    const comoCliente: Actor = { id: l1.id, papel: "cliente" }; // papel agora vem do banco
    const [u] = await db.select().from(usuarios).where(eq(usuarios.id, l1.id));
    expect(u.papel).toBe("cliente");
    await expect(assertEmpresaAcesso(db, comoCliente, empId)).resolves.toBeUndefined(); // depois
    const [vinc] = await db.select().from(empresaUsuarios).where(eq(empresaUsuarios.usuarioId, l1.id));
    expect(vinc.empresaId).toBe(empId);
    const [lead] = await db.select().from(leads).where(eq(leads.id, lead1Id));
    expect(lead.status).toBe("virou_cliente");
    expect(lead.empresaId).toBe(empId);
  });

  it("não converte admin e ignora empresa inexistente", async () => {
    expect(await virarCliente(db, admin, lead1Id, "00000000-0000-4000-8000-000000000000")).toBeNull();
  });

  it("limite de uso: bloqueia depois da cota e guarda só hash", async () => {
    const chave = chaveDeLimite("teste", `ip-${tag}`);
    chaves.push(chave);
    expect(chave).not.toContain(tag);
    expect(await consumirCota(db, chave, 2, 60)).toBe(true);
    expect(await consumirCota(db, chave, 2, 60)).toBe(true);
    expect(await consumirCota(db, chave, 2, 60)).toBe(false);
    // fora da janela de tempo, a cota libera de novo
    expect(await consumirCota(db, chave, 2, 60, new Date(Date.now() + 61 * 60_000))).toBe(true);
  });
});
