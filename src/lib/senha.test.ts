import { describe, expect, it } from "vitest";
import { conferirSenha, hashSenha, validarSenha } from "./senha";

describe("senha", () => {
  it("guarda só o hash e confere a senha certa", async () => {
    const h = await hashSenha("minha senha 123");
    expect(h.startsWith("s1$")).toBe(true);
    expect(h).not.toContain("minha senha");
    expect(await conferirSenha("minha senha 123", h)).toBe(true);
  });

  it("recusa senha errada, hash vazio e hash malformado", async () => {
    const h = await hashSenha("minha senha 123");
    expect(await conferirSenha("outra senha 123", h)).toBe(false);
    expect(await conferirSenha("minha senha 123", null)).toBe(false);
    expect(await conferirSenha("minha senha 123", "lixo")).toBe(false);
  });

  it("gera hashes diferentes para a mesma senha (sal)", async () => {
    expect(await hashSenha("repetida123")).not.toBe(await hashSenha("repetida123"));
  });

  it("valida tamanho e mistura de letras e números", () => {
    expect(validarSenha("curta1")).toMatch(/pelo menos 8/);
    expect(validarSenha("somenteletras")).toMatch(/letras e números/);
    expect(validarSenha("123456789")).toMatch(/letras e números/);
    expect(validarSenha("a".repeat(129) + "1")).toMatch(/no máximo/);
    expect(validarSenha("senha boa 2026")).toBeNull();
  });
});
