/**
 * DAL da Fase 5: leads, Raio-X e Kit de avaliações.
 * Regras: o dono (usuarioId) vê só os próprios Raio-X e kits; admin vê tudo; nenhum lead acessa dados de empresa.
 */
import { and, desc, eq } from "drizzle-orm";
import type { Db } from "@/db";
import {
  empresaUsuarios,
  empresas,
  kitsGoogle,
  leads,
  raioX,
  usuarios,
  type KitGoogle,
  type Lead,
  type RaioX,
  type Usuario,
} from "@/db/schema";
import { calcularRaioX, VERSAO_REGRAS, type Respostas } from "@/lib/raio-x";
import { AcessoNegadoError, type Actor } from "./dal";

/** Versão do texto de privacidade aceito no cadastro (mude quando o texto mudar). */
export const VERSAO_CONSENTIMENTO = "2026-11";

function assertDono(actor: Actor, usuarioId: string) {
  if (actor.papel === "admin" || actor.id === usuarioId) return;
  throw new AcessoNegadoError();
}

function assertAdmin(actor: Actor) {
  if (actor.papel !== "admin") throw new AcessoNegadoError();
}

// ───────── cadastro ─────────

export type DadosContato = { nome: string; email: string; telefone: string };

/**
 * Acha ou cria o usuário. Quem já existe (cliente, admin ou lead) mantém o papel: o cadastro público
 * NUNCA promove nem rebaixa ninguém.
 */
export async function garantirUsuario(db: Db, c: DadosContato): Promise<Usuario> {
  const email = c.email.trim().toLowerCase();
  const [existente] = await db.select().from(usuarios).where(eq(usuarios.email, email)).limit(1);
  if (existente) {
    // só completa dados que faltam; não sobrescreve o que a Ace cadastrou
    if (!existente.name || !existente.telefone) {
      await db
        .update(usuarios)
        .set({ name: existente.name ?? c.nome, telefone: existente.telefone ?? c.telefone })
        .where(eq(usuarios.id, existente.id));
    }
    return existente;
  }
  const [novo] = await db
    .insert(usuarios)
    .values({ email, name: c.nome.trim().slice(0, 120), telefone: c.telefone.trim().slice(0, 40), papel: "lead" })
    .returning();
  return novo;
}

/** Cria o registro de lead (uma vez por usuário lead). Devolve null para quem não é lead. */
export async function registrarLead(db: Db, usuario: Usuario, origem: Lead["origem"]): Promise<Lead | null> {
  if (usuario.papel !== "lead") return null;
  const [ja] = await db.select().from(leads).where(eq(leads.usuarioId, usuario.id)).limit(1);
  if (ja) return ja;
  const [novo] = await db
    .insert(leads)
    .values({ usuarioId: usuario.id, origem, consentimentoVersao: VERSAO_CONSENTIMENTO })
    .onConflictDoNothing({ target: leads.usuarioId })
    .returning();
  if (novo) return novo;
  const [again] = await db.select().from(leads).where(eq(leads.usuarioId, usuario.id)).limit(1);
  return again ?? null;
}

// ───────── Raio-X ─────────

export type DadosNegocio = { nomeNegocio: string; segmento: string | null; instagram: string | null; googleUrl: string | null; whatsapp: string | null };

export async function salvarRaioX(db: Db, usuarioId: string, negocio: DadosNegocio, respostas: Respostas): Promise<RaioX> {
  const r = calcularRaioX(respostas);
  const [row] = await db
    .insert(raioX)
    .values({
      usuarioId,
      nomeNegocio: negocio.nomeNegocio.trim().slice(0, 160),
      segmento: negocio.segmento?.trim().slice(0, 160) || null,
      instagram: negocio.instagram?.trim().slice(0, 120) || null,
      googleUrl: negocio.googleUrl?.trim().slice(0, 600) || null,
      whatsapp: negocio.whatsapp?.trim().slice(0, 40) || null,
      respostas,
      notaX10: r.notaX10,
      prioridades: r.prioridades.map((p) => p.id),
      versaoRegras: VERSAO_REGRAS,
    })
    .returning();
  return row;
}

export async function getRaioX(db: Db, actor: Actor, id: string): Promise<RaioX | null> {
  const [r] = await db.select().from(raioX).where(eq(raioX.id, id)).limit(1);
  if (!r) return null;
  assertDono(actor, r.usuarioId);
  return r;
}

export async function listRaioX(db: Db, actor: Actor): Promise<RaioX[]> {
  return db.select().from(raioX).where(eq(raioX.usuarioId, actor.id)).orderBy(desc(raioX.criadoEm));
}

// ───────── Kit de avaliações Google ─────────

export async function criarKit(db: Db, actor: Actor, nomeNegocio: string, googleUrl: string): Promise<KitGoogle> {
  const [k] = await db.insert(kitsGoogle).values({ usuarioId: actor.id, nomeNegocio: nomeNegocio.trim().slice(0, 120), googleUrl }).returning();
  return k;
}

export async function getKit(db: Db, actor: Actor, id: string): Promise<KitGoogle | null> {
  const [k] = await db.select().from(kitsGoogle).where(eq(kitsGoogle.id, id)).limit(1);
  if (!k) return null;
  assertDono(actor, k.usuarioId);
  return k;
}

export async function listKits(db: Db, actor: Actor): Promise<KitGoogle[]> {
  return db.select().from(kitsGoogle).where(eq(kitsGoogle.usuarioId, actor.id)).orderBy(desc(kitsGoogle.criadoEm));
}

// ───────── admin ─────────

export type LeadAdmin = {
  lead: Lead;
  nome: string | null;
  email: string;
  telefone: string | null;
  papel: Usuario["papel"];
  ultimoRaioX: { id: string; nomeNegocio: string; notaX10: number; criadoEm: Date } | null;
  kits: number;
};

export async function listLeadsAdmin(db: Db, actor: Actor): Promise<LeadAdmin[]> {
  assertAdmin(actor);
  const rows = await db
    .select({ lead: leads, nome: usuarios.name, email: usuarios.email, telefone: usuarios.telefone, papel: usuarios.papel })
    .from(leads)
    .innerJoin(usuarios, eq(usuarios.id, leads.usuarioId))
    .orderBy(desc(leads.criadoEm));
  const [todosRx, todosKits] = await Promise.all([
    db.select().from(raioX).orderBy(desc(raioX.criadoEm)),
    db.select({ usuarioId: kitsGoogle.usuarioId }).from(kitsGoogle),
  ]);
  return rows.map((r) => {
    const rx = todosRx.find((x) => x.usuarioId === r.lead.usuarioId);
    return {
      ...r,
      ultimoRaioX: rx ? { id: rx.id, nomeNegocio: rx.nomeNegocio, notaX10: rx.notaX10, criadoEm: rx.criadoEm } : null,
      kits: todosKits.filter((k) => k.usuarioId === r.lead.usuarioId).length,
    };
  });
}

export async function contarLeadsNovos(db: Db, actor: Actor): Promise<number> {
  assertAdmin(actor);
  const rows = await db.select({ id: leads.id }).from(leads).where(eq(leads.status, "novo"));
  return rows.length;
}

export async function atualizarStatusLead(db: Db, actor: Actor, leadId: string, status: "novo" | "contatado"): Promise<void> {
  assertAdmin(actor);
  await db
    .update(leads)
    .set({ status, contatadoEm: status === "contatado" ? new Date() : null })
    .where(and(eq(leads.id, leadId), eq(leads.status, status === "novo" ? "contatado" : "novo")));
}

/** Lead vira cliente: o MESMO login passa a ver a área do cliente (papel muda, vínculo com a empresa é criado). */
export async function virarCliente(db: Db, actor: Actor, leadId: string, empresaId: string): Promise<{ email: string } | null> {
  assertAdmin(actor);
  const [l] = await db.select().from(leads).where(eq(leads.id, leadId)).limit(1);
  const [e] = await db.select({ id: empresas.id }).from(empresas).where(eq(empresas.id, empresaId)).limit(1);
  if (!l || !e) return null;
  const [u] = await db.select().from(usuarios).where(eq(usuarios.id, l.usuarioId)).limit(1);
  if (!u || u.papel === "admin") return null;
  await db.update(usuarios).set({ papel: "cliente" }).where(eq(usuarios.id, u.id));
  await db.insert(empresaUsuarios).values({ empresaId, usuarioId: u.id }).onConflictDoNothing();
  await db.update(leads).set({ status: "virou_cliente", empresaId }).where(eq(leads.id, leadId));
  return { email: u.email };
}
