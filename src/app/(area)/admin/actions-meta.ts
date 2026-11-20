"use server";

/** Server Actions da Fase 6 (admin): conectar, sincronizar e desconectar o Instagram de uma empresa. */
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getOrm } from "@/db";
import { conectarInstagram, desconectarInstagram, sincronizarEmpresa } from "@/server/dal-meta";
import { requireAdmin } from "@/server/session";

function voltar(tipo: "ok" | "erro", msg: string): never {
  redirect(`/admin/conexoes?${tipo}=${encodeURIComponent(msg)}`);
}
const uuid = z.string().uuid();
const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();

export async function conectar(fd: FormData) {
  const admin = await requireAdmin();
  const empresaId = uuid.parse(str(fd, "empresaId"));
  let msg: string | null = null;
  try {
    await conectarInstagram(getOrm(), { id: admin.id, papel: "admin" }, { empresaId, igUserId: str(fd, "igUserId"), token: str(fd, "token") });
  } catch (e) {
    msg = e instanceof Error ? e.message : "Não foi possível conectar.";
  }
  revalidatePath("/admin/conexoes");
  if (msg) voltar("erro", msg);
  voltar("ok", "Instagram conectado");
}

export async function sincronizar(fd: FormData) {
  const admin = await requireAdmin();
  const empresaId = uuid.parse(str(fd, "empresaId"));
  let msg: string | null = null;
  let ok = "";
  try {
    const r = await sincronizarEmpresa(getOrm(), { id: admin.id, papel: "admin" }, empresaId);
    ok = `${r.atualizados} post(s) atualizado(s)${r.semMatch ? `, ${r.semMatch} sem correspondência no Instagram` : ""}${r.seguidores != null ? `, ${r.seguidores} seguidores` : ""}`;
  } catch (e) {
    msg = e instanceof Error ? e.message : "Falha na sincronização.";
  }
  revalidatePath("/admin", "layout");
  revalidatePath("/cliente", "layout");
  if (msg) voltar("erro", msg);
  voltar("ok", ok);
}

export async function desconectar(fd: FormData) {
  const admin = await requireAdmin();
  await desconectarInstagram(getOrm(), { id: admin.id, papel: "admin" }, uuid.parse(str(fd, "empresaId")));
  revalidatePath("/admin/conexoes");
  voltar("ok", "Instagram desconectado");
}
