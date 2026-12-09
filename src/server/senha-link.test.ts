/** Link para criar/redefinir senha (banco = branch "test" do Neon). */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { eq, inArray } from "drizzle-orm";
import { createDb } from "@/db";
import { tokensVerificacao, usuarios } from "@/db/schema";
import { conferirSenha } from "@/lib/senha";
import { criarTokenSenha, definirSenhaComToken, definirSenhaDireto } from "./senha-link";

const url = process.env.TEST_DATABASE_URL;
const suite = url ? describe : describe.skip;

suite("senha por link (banco)", () => {
  const db = createDb(url ?? "postgresql://x:y@localhost/x");
  const tag = `senha-${Date.now()}`;
  const email = `cliente.${tag}@teste.local`;
  let userId = "";

  beforeAll(async () => {
    const [u] = await db.insert(usuarios).values({ email, papel: "cliente" }).returning();
    userId = u.id;
  });

  afterAll(async () => {
    await db.delete(tokensVerificacao).where(eq(tokensVerificacao.identifier, `senha:${email}`));
    await db.delete(usuarios).where(inArray(usuarios.id, [userId]));
  });

  const hashAtual = async () => (await db.select({ h: usuarios.senhaHash }).from(usuarios).where(eq(usuarios.id, userId)))[0].h;

  it("o token vale uma vez só e grava a senha como hash", async () => {
    const token = (await criarTokenSenha(db, email))!;
    const r = await definirSenhaComToken(db, email, token, "primeira senha 1");
    expect(r).toEqual({ ok: true, usuarioId: userId });
    const h = await hashAtual();
    expect(h).not.toContain("primeira senha");
    expect(await conferirSenha("primeira senha 1", h)).toBe(true);

    const outra = await definirSenhaComToken(db, email, token, "segunda senha 2");
    expect(outra.ok).toBe(false); // já usado
    expect(await conferirSenha("primeira senha 1", await hashAtual())).toBe(true);
  });

  it("token vencido, de outro e-mail ou inventado não troca a senha", async () => {
    const antes = await hashAtual();
    const velho = (await criarTokenSenha(db, email, new Date(Date.now() - 3 * 86_400_000)))!;
    expect((await definirSenhaComToken(db, email, velho, "senha nova 123")).ok).toBe(false);
    expect((await definirSenhaComToken(db, email, "inventado", "senha nova 123")).ok).toBe(false);

    const valido = (await criarTokenSenha(db, email))!;
    expect((await definirSenhaComToken(db, `outro.${tag}@teste.local`, valido, "senha nova 123")).ok).toBe(false);
    expect(await hashAtual()).toBe(antes);
  });

  it("senha fraca é recusada e o token continua valendo", async () => {
    const token = (await criarTokenSenha(db, email))!;
    const fraca = await definirSenhaComToken(db, email, token, "curta");
    expect(fraca.ok).toBe(false);
    const boa = await definirSenhaComToken(db, email, token, "senha nova 123");
    expect(boa.ok).toBe(true);
  });

  it("limita quantos links ativos existem por e-mail", async () => {
    const tokens = [];
    for (let i = 0; i < 8; i++) tokens.push(await criarTokenSenha(db, email));
    expect(tokens.filter(Boolean).length).toBeLessThanOrEqual(5);
    expect(tokens.at(-1)).toBeNull();
  });

  it("definirSenhaDireto serve para scripts e valida a senha", async () => {
    expect(await definirSenhaDireto(db, email, "direta senha 9")).toBe(true);
    expect(await conferirSenha("direta senha 9", await hashAtual())).toBe(true);
    expect(await definirSenhaDireto(db, `nao.existe.${tag}@teste.local`, "direta senha 9")).toBe(false);
    await expect(definirSenhaDireto(db, email, "fraca")).rejects.toThrow();
  });
});
