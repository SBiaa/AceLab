/**
 * Controle de acesso por ferramenta (consultas). O guarda das páginas é `requireFerramenta`, em ./session.
 */
import { desc, eq } from "drizzle-orm";
import type { Db } from "@/db";
import { assinaturasMembro, ferramentasAcesso, type NivelAcesso } from "@/db/schema";
import { FERRAMENTAS, getFerramenta, liberada, niveisDe, regraDe, type ChaveFerramenta, type Ferramenta, type Regra } from "@/lib/ferramentas";
import { hojeISO } from "@/lib/format";
import type { Actor } from "./dal";

export async function listAssinaturasMembro(db: Db, usuarioId: string) {
  return db.select().from(assinaturasMembro).where(eq(assinaturasMembro.usuarioId, usuarioId)).orderBy(desc(assinaturasMembro.criadoEm));
}

export async function niveisDoUsuario(db: Db, actor: Actor): Promise<Set<NivelAcesso>> {
  if (actor.papel === "admin") return niveisDe("admin", []);
  return niveisDe(actor.papel, await listAssinaturasMembro(db, actor.id), hojeISO());
}

/** Regras salvas no banco, por chave. */
export async function regrasSalvas(db: Db): Promise<Map<string, Regra>> {
  const rows = await db.select().from(ferramentasAcesso);
  return new Map(rows.map((r) => [r.chave, { niveis: r.niveis, ativa: r.ativa }]));
}

export type FerramentaDoUsuario = Ferramenta & { regra: Regra; liberada: boolean };

/** Todas as ferramentas do catálogo com a regra em vigor e se esta pessoa pode usar. */
export async function listFerramentasDoUsuario(db: Db, actor: Actor): Promise<FerramentaDoUsuario[]> {
  const [salvas, niveis] = await Promise.all([regrasSalvas(db), niveisDoUsuario(db, actor)]);
  return (FERRAMENTAS as readonly Ferramenta[]).map((f) => {
    const regra = regraDe(f, salvas.get(f.chave));
    return { ...f, regra, liberada: liberada(regra, actor.papel, niveis) };
  });
}

export async function podeUsar(db: Db, actor: Actor, chave: ChaveFerramenta): Promise<boolean> {
  const f = getFerramenta(chave);
  if (!f) return false;
  const [salvas, niveis] = await Promise.all([regrasSalvas(db), niveisDoUsuario(db, actor)]);
  return liberada(regraDe(f, salvas.get(chave)), actor.papel, niveis);
}

/** Para páginas públicas (ex.: Raio-X): só respeita o liga/desliga do admin. */
export async function ferramentaPublicaAtiva(db: Db, chave: ChaveFerramenta): Promise<boolean> {
  const [r] = await db.select({ ativa: ferramentasAcesso.ativa }).from(ferramentasAcesso).where(eq(ferramentasAcesso.chave, chave)).limit(1);
  return r?.ativa ?? true;
}

// ───────── admin ─────────

export async function salvarRegra(db: Db, actor: Actor, chave: string, regra: Regra): Promise<void> {
  if (actor.papel !== "admin") throw new Error("Acesso negado");
  if (!getFerramenta(chave)) throw new Error("Ferramenta desconhecida");
  const valores = { niveis: regra.niveis, ativa: regra.ativa, atualizadoEm: new Date() };
  await db.insert(ferramentasAcesso).values({ chave, ...valores }).onConflictDoUpdate({ target: ferramentasAcesso.chave, set: valores });
}
