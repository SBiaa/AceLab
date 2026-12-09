/**
 * Cria (ou promove) o admin. Uso:
 *   ADMIN_EMAIL=bia@exemplo.com ADMIN_NOME="Bia" npm run admin:criar
 * (ou defina ADMIN_EMAIL / ADMIN_NOME no .env.local). Com ADMIN_SENHA a senha já fica definida;
 * sem ela, use "Esqueci minha senha" em /entrar (ou `npm run senha:definir`).
 */
import { loadEnv } from "./_env";
import { eq } from "drizzle-orm";
import { createDb } from "../src/db";
import { usuarios } from "../src/db/schema";
import { hashSenha, validarSenha } from "../src/lib/senha";

async function main() {
  loadEnv();
  const url = process.env.DATABASE_URL;
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  if (!url) throw new Error("DATABASE_URL não configurada");
  if (!email) throw new Error("Defina ADMIN_EMAIL");
  const db = createDb(url);
  const senha = process.env.ADMIN_SENHA;
  if (senha) {
    const problema = validarSenha(senha);
    if (problema) throw new Error(`ADMIN_SENHA: ${problema}`);
  }
  const senhaHash = senha ? await hashSenha(senha) : undefined;

  const [existente] = await db.select().from(usuarios).where(eq(usuarios.email, email)).limit(1);
  if (existente) {
    await db.update(usuarios).set({ papel: "admin", ...(senhaHash ? { senhaHash } : {}) }).where(eq(usuarios.id, existente.id));
    console.log(`Usuário ${email} agora é admin.`);
  } else {
    await db.insert(usuarios).values({ email, name: process.env.ADMIN_NOME ?? "Admin", papel: "admin", senhaHash });
    console.log(`Admin ${email} criado.`);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
