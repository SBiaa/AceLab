"use server";

/** Server Actions de leads (admin). Todas começam com requireAdmin(). */
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getOrm } from "@/db";
import { enviarLinkDeSenha } from "@/server/senha-link";
import { atualizarStatusLead, virarCliente } from "@/server/dal-leads";
import { requireAdmin } from "@/server/session";

const uuid = z.string().uuid();

function voltar(tipo: "ok" | "erro", msg: string): never {
  redirect(`/admin/leads?${tipo}=${encodeURIComponent(msg)}`);
}

export async function marcarLead(fd: FormData) {
  const actor = await requireAdmin();
  const id = uuid.parse(String(fd.get("id") ?? ""));
  const status = fd.get("status") === "contatado" ? "contatado" : "novo";
  await atualizarStatusLead(getOrm(), actor, id, status);
  revalidatePath("/admin", "layout");
  voltar("ok", status === "contatado" ? "Lead marcado como contatado" : "Lead voltou para novo");
}

/** Lead vira cliente: mesmo login, papel `cliente`, vínculo com a empresa e convite por e-mail. */
export async function converterLead(fd: FormData) {
  const actor = await requireAdmin();
  const id = uuid.parse(String(fd.get("id") ?? ""));
  const empresa = uuid.safeParse(String(fd.get("empresaId") ?? ""));
  if (!empresa.success) voltar("erro", "Escolha a empresa do cliente");
  const r = await virarCliente(getOrm(), actor, id, empresa.data);
  if (!r) voltar("erro", "Não foi possível converter este lead.");
  const enviou = await enviarLinkDeSenha(r.email, "convite", "/cliente");
  revalidatePath("/admin", "layout");
  voltar(enviou ? "ok" : "erro", enviou ? `${r.email} agora é cliente e recebeu o convite` : "Convertido, mas o e-mail não foi enviado. Reenvie o convite na página da empresa.");
}
