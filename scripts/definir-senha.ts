/**
 * Define a senha de um usuário que já existe (útil para o primeiro admin e para contas de teste). Uso:
 *   EMAIL=bia@exemplo.com SENHA='uma senha boa 123' npm run senha:definir
 * Não deixa a senha no histórico do navegador nem em e-mail; ela só passa por aqui e é guardada como hash.
 */
import { loadEnv } from "./_env";
import { eq } from "drizzle-orm";
import { createDb } from "../src/db";
import { usuarios } from "../src/db/schema";
import { hashSenha, validarSenha } from "../src/lib/senha";

async function main() {
  loadEnv();
  const url = process.env.DATABASE_URL;
  const email = (process.env.EMAIL ?? process.env.ADMIN_EMAIL)?.trim().toLowerCase();
  const senha = process.env.SENHA ?? process.env.ADMIN_SENHA;
  if (!url) throw new Error("DATABASE_URL não configurada");
  if (!email || !senha) throw new Error("Defina EMAIL e SENHA");
  const problema = validarSenha(senha);
  if (problema) throw new Error(problema);

  const db = createDb(url);
  const r = await db.update(usuarios).set({ senhaHash: await hashSenha(senha) }).where(eq(usuarios.email, email)).returning({ id: usuarios.id });
  if (r.length === 0) throw new Error(`Não existe usuário com o e-mail ${email}.`);
  console.log(`Senha de ${email} definida.`);
}

main().catch((e) => {
  console.error(e.message ?? e);
  process.exit(1);
});
