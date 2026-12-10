"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getOrm } from "@/db";
import { listEmpresasDoUsuario } from "@/server/dal";
import { COOKIE_EMPRESA, requireCliente } from "@/server/session";

/** Troca a empresa em exibição. Guarda num cookie para valer em todas as telas da área do cliente. */
export async function escolherEmpresa(fd: FormData) {
  const actor = await requireCliente();
  const id = String(fd.get("empresa") ?? "");
  const voltar = String(fd.get("voltar") ?? "/cliente");
  const destino = voltar.startsWith("/cliente") ? voltar.split("?")[0] : "/cliente";
  const lista = await listEmpresasDoUsuario(getOrm(), actor);
  if (lista.some((e) => e.id === id)) {
    (await cookies()).set(COOKIE_EMPRESA, id, {
      path: "/cliente",
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: 60 * 60 * 24 * 365,
    });
  }
  redirect(destino);
}
