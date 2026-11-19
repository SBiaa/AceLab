import { loadEnv } from "./_env";
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { migrate } from "drizzle-orm/neon-http/migrator";

// Uso: npm run db:migrate   (usa DATABASE_URL, ou MIGRATE_DATABASE_URL se definido)
async function main() {
  loadEnv();
  const url = process.env.MIGRATE_DATABASE_URL ?? process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL não configurada");
  await migrate(drizzle(neon(url)), { migrationsFolder: "./drizzle" });
  console.log("Migrações aplicadas.");
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
