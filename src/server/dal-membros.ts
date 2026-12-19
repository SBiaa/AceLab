/** Admin: membros (usuários "lead") e as assinaturas pagas da plataforma. */
import { and, desc, eq, inArray } from "drizzle-orm";
import type { Db } from "@/db";
import { assinaturasMembro, perfisMembro, usuarios } from "@/db/schema";
import { assinaturaVigente } from "@/lib/ferramentas";
import { hojeISO } from "@/lib/format";
import { AcessoNegadoError, type Actor } from "./dal";

function exigirAdmin(actor: Actor) {
  if (actor.papel !== "admin") throw new AcessoNegadoError();
}

export async function listMembros(db: Db, actor: Actor, hoje = hojeISO()) {
  exigirAdmin(actor);
  const membros = await db
    .select({
      id: usuarios.id,
      nome: usuarios.name,
      email: usuarios.email,
      criadoEm: usuarios.criadoEm,
      apelido: perfisMembro.apelido,
      nomeNegocio: perfisMembro.nomeNegocio,
    })
    .from(usuarios)
    .leftJoin(perfisMembro, eq(perfisMembro.usuarioId, usuarios.id))
    .where(eq(usuarios.papel, "lead"))
    .orderBy(desc(usuarios.criadoEm));
  const ids = membros.map((m) => m.id);
  const assinaturas = ids.length
    ? await db.select().from(assinaturasMembro).where(inArray(assinaturasMembro.usuarioId, ids)).orderBy(desc(assinaturasMembro.criadoEm))
    : [];
  return membros.map((m) => {
    const minhas = assinaturas.filter((a) => a.usuarioId === m.id);
    return { ...m, vigente: minhas.find((a) => assinaturaVigente(a, hoje)) ?? null, ultima: minhas[0] ?? null };
  });
}

export async function ativarAssinaturaMembro(
  db: Db,
  actor: Actor,
  dados: { usuarioId: string; inicio: string; fim: string | null; valorCentavos: number | null; observacao: string | null; status: "ativa" | "teste" }
) {
  exigirAdmin(actor);
  const [u] = await db.select({ papel: usuarios.papel }).from(usuarios).where(eq(usuarios.id, dados.usuarioId)).limit(1);
  if (!u) throw new AcessoNegadoError();
  const [a] = await db.insert(assinaturasMembro).values(dados).returning();
  return a;
}

/** Encerra hoje todas as assinaturas ainda abertas do membro. */
export async function encerrarAssinaturasMembro(db: Db, actor: Actor, usuarioId: string, hoje = hojeISO()) {
  exigirAdmin(actor);
  await db
    .update(assinaturasMembro)
    .set({ status: "encerrada", fim: hoje })
    .where(and(eq(assinaturasMembro.usuarioId, usuarioId), inArray(assinaturasMembro.status, ["ativa", "teste", "pausada"])));
}
