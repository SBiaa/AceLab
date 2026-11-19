/**
 * Teste de isolamento: o cliente A NÃO pode ver dados do cliente B.
 * Roda contra o branch "test" do Neon (TEST_DATABASE_URL) — nunca contra produção.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { inArray } from "drizzle-orm";
import { createDb } from "@/db";
import { assinaturas, empresaUsuarios, empresas, faturas, usuarios } from "@/db/schema";
import {
  AcessoNegadoError,
  getAssinaturaVigente,
  getContratoUrl,
  getEmpresa,
  getMeuPlano,
  listEmpresasDoUsuario,
  listFaturasDaEmpresa,
  type Actor,
} from "./dal";

const url = process.env.TEST_DATABASE_URL;
const suite = url ? describe : describe.skip;

suite("isolamento entre clientes", () => {
  const db = createDb(url ?? "postgresql://x:y@localhost/x");
  const tag = `isolamento-${Date.now()}`;
  let a: Actor, b: Actor, admin: Actor, lead: Actor;
  let empA = "", empB = "", faturaB = "";
  const ids: string[] = [];

  beforeAll(async () => {
    const mk = async (papel: "admin" | "cliente" | "lead", nome: string) => {
      const [u] = await db.insert(usuarios).values({ email: `${nome}.${tag}@teste.local`, papel, name: nome }).returning();
      ids.push(u.id);
      return { id: u.id, papel } as Actor;
    };
    a = await mk("cliente", "a");
    b = await mk("cliente", "b");
    admin = await mk("admin", "admin");
    lead = await mk("lead", "lead");

    const [ea] = await db.insert(empresas).values({ nome: `Empresa A ${tag}` }).returning();
    const [eb] = await db.insert(empresas).values({ nome: `Empresa B ${tag}` }).returning();
    empA = ea.id;
    empB = eb.id;
    await db.insert(empresaUsuarios).values([
      { empresaId: empA, usuarioId: a.id },
      { empresaId: empB, usuarioId: b.id },
    ]);
    const [subB] = await db
      .insert(assinaturas)
      .values({ empresaId: empB, valorAcordadoCentavos: 90000, inicio: "2026-01-01", contratoUrl: "https://contrato.local/b.pdf" })
      .returning();
    const [fb] = await db
      .insert(faturas)
      .values({ assinaturaId: subB.id, competencia: "2026-11-01", descricao: "Novembro", valorCentavos: 90000, vencimento: "2026-11-10" })
      .returning();
    faturaB = fb.id;
  });

  afterAll(async () => {
    // cascata remove vínculos, assinaturas e faturas
    await db.delete(empresas).where(inArray(empresas.id, [empA, empB].filter(Boolean)));
    if (ids.length) await db.delete(usuarios).where(inArray(usuarios.id, ids));
  });

  it("cliente A lista só a própria empresa", async () => {
    const lista = await listEmpresasDoUsuario(db, a);
    expect(lista.map((e) => e.id)).toEqual([empA]);
  });

  it("cliente A não lê a empresa B nem nenhum dado dela", async () => {
    await expect(getEmpresa(db, a, empB)).rejects.toBeInstanceOf(AcessoNegadoError);
    await expect(getAssinaturaVigente(db, a, empB)).rejects.toBeInstanceOf(AcessoNegadoError);
    await expect(getMeuPlano(db, a, empB, "2026-11-01")).rejects.toBeInstanceOf(AcessoNegadoError);
    await expect(listFaturasDaEmpresa(db, a, empB)).rejects.toBeInstanceOf(AcessoNegadoError);
    await expect(getContratoUrl(db, a, empB)).rejects.toBeInstanceOf(AcessoNegadoError);
  });

  it("cliente B enxerga os próprios dados (e a fatura existe)", async () => {
    const f = await listFaturasDaEmpresa(db, b, empB);
    expect(f.map((x) => x.id)).toContain(faturaB);
    expect(await getContratoUrl(db, b, empB)).toBe("https://contrato.local/b.pdf");
  });

  it("lead não acessa nenhuma empresa", async () => {
    await expect(getEmpresa(db, lead, empA)).rejects.toBeInstanceOf(AcessoNegadoError);
    expect(await listEmpresasDoUsuario(db, lead)).toEqual([]);
  });

  it("admin acessa qualquer empresa", async () => {
    expect((await getEmpresa(db, admin, empA))?.id).toBe(empA);
    expect((await listFaturasDaEmpresa(db, admin, empB)).length).toBe(1);
  });
});
