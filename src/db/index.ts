import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema";

export function createDb(url: string) {
  return drizzle(neon(url), { schema });
}

export type Db = ReturnType<typeof createDb>;

let cached: Db | undefined;

/** Conexão padrão (DATABASE_URL). Nos testes, passe um `Db` explícito para a camada de dados. */
export function getOrm(): Db {
  if (!cached) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error("DATABASE_URL não configurada");
    cached = createDb(url);
  }
  return cached;
}

export * from "./schema";
