"use server";

/** Server Actions do blog do site. Todas começam com requireAdmin(). */
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, eq, ne } from "drizzle-orm";
import { z } from "zod";
import { getOrm } from "@/db";
import { artigoStatusEnum, artigos } from "@/db/schema";
import { slugify } from "@/lib/markdown";
import { UploadError, enviarArquivo } from "@/lib/upload";
import { requireAdmin } from "@/server/session";

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const opt = (fd: FormData, k: string) => str(fd, k) || null;
const uuid = z.string().uuid();

function voltar(path: string, tipo: "ok" | "erro", msg: string): never {
  redirect(`${path}${path.includes("?") ? "&" : "?"}${tipo}=${encodeURIComponent(msg)}`);
}

const artigoSchema = z.object({
  titulo: z.string().min(3, "Dê um título ao artigo").max(160, "Título muito longo (máx. 160)"),
  slug: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Endereço inválido: use letras minúsculas, números e hífens").max(80),
  resumo: z.string().max(300, "Resumo muito longo (máx. 300)").nullable(),
  conteudo: z.string().max(100_000),
  status: z.enum(artigoStatusEnum.enumValues),
  publicadoEm: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data inválida").nullable(),
  capaUrl: z
    .string()
    .url()
    .refine((u) => /^https?:\/\//i.test(u), "O link da capa precisa começar com http:// ou https://")
    .nullable(),
});

/** Converte "YYYY-MM-DD" para meio-dia de Brasília (evita o artigo cair no dia anterior por fuso). */
function dataPublicacao(iso: string | null, atual: Date | null): Date | null {
  if (iso) return new Date(`${iso}T12:00:00-03:00`);
  return atual ?? new Date();
}

async function lerArtigo(fd: FormData, id: string | null, capaAtual: string | null, publicadoAtual: Date | null) {
  const titulo = str(fd, "titulo");
  const p = artigoSchema.safeParse({
    titulo,
    slug: slugify(str(fd, "slug") || titulo),
    resumo: opt(fd, "resumo"),
    conteudo: String(fd.get("conteudo") ?? "").replace(/\r\n?/g, "\n"),
    status: str(fd, "status") || "rascunho",
    publicadoEm: opt(fd, "publicadoEm"),
    capaUrl: opt(fd, "capaUrl") ?? capaAtual,
  });
  if (!p.success) return { erro: p.error.issues[0]?.message ?? "Dados inválidos" } as const;
  if (p.data.status === "publicado" && !p.data.conteudo.trim()) return { erro: "Escreva o texto antes de publicar." } as const;

  const db = getOrm();
  const [repetido] = await db
    .select({ id: artigos.id })
    .from(artigos)
    .where(id ? and(eq(artigos.slug, p.data.slug), ne(artigos.id, id)) : eq(artigos.slug, p.data.slug))
    .limit(1);
  if (repetido) return { erro: `Já existe um artigo com o endereço /blog/${p.data.slug}. Mude o endereço.` } as const;

  let capaUrl = p.data.capaUrl;
  if (str(fd, "removerCapa") === "1") capaUrl = null;
  try {
    const arq = fd.get("capaArquivo");
    if (arq instanceof File && arq.size > 0) capaUrl = await enviarArquivo(arq, "blog");
  } catch (e) {
    if (e instanceof UploadError) return { erro: e.message } as const;
    throw e;
  }

  const publicadoEm = p.data.status === "publicado" ? dataPublicacao(p.data.publicadoEm, publicadoAtual) : p.data.publicadoEm ? dataPublicacao(p.data.publicadoEm, null) : publicadoAtual;

  return {
    ok: {
      titulo: p.data.titulo,
      slug: p.data.slug,
      resumo: p.data.resumo,
      conteudo: p.data.conteudo,
      status: p.data.status,
      capaUrl,
      publicadoEm,
      atualizadoEm: new Date(),
    },
  } as const;
}

function revalidarBlog(slugs: (string | null | undefined)[] = []) {
  revalidatePath("/admin/blog", "layout");
  revalidatePath("/blog");
  for (const s of slugs) if (s) revalidatePath(`/blog/${s}`);
}

export async function criarArtigo(fd: FormData) {
  await requireAdmin();
  const r = await lerArtigo(fd, null, null, null);
  if ("erro" in r) voltar("/admin/blog/novo", "erro", r.erro ?? "Dados inválidos");
  const [novo] = await getOrm().insert(artigos).values(r.ok).returning({ id: artigos.id });
  revalidarBlog([r.ok.slug]);
  voltar(`/admin/blog/${novo.id}`, "ok", r.ok.status === "publicado" ? "Artigo publicado" : "Rascunho salvo");
}

export async function atualizarArtigo(fd: FormData) {
  await requireAdmin();
  const id = uuid.parse(str(fd, "id"));
  const back = `/admin/blog/${id}`;
  const db = getOrm();
  const [atual] = await db.select().from(artigos).where(eq(artigos.id, id)).limit(1);
  if (!atual) voltar("/admin/blog", "erro", "Artigo não encontrado");
  const r = await lerArtigo(fd, id, atual.capaUrl, atual.publicadoEm);
  if ("erro" in r) voltar(back, "erro", r.erro ?? "Dados inválidos");
  await db.update(artigos).set(r.ok).where(eq(artigos.id, id));
  revalidarBlog([atual.slug, r.ok.slug]);
  voltar(back, "ok", r.ok.status === "publicado" ? "Artigo salvo e publicado" : "Rascunho salvo");
}

export async function excluirArtigo(fd: FormData) {
  await requireAdmin();
  const id = uuid.parse(str(fd, "id"));
  const [apagado] = await getOrm().delete(artigos).where(eq(artigos.id, id)).returning({ slug: artigos.slug });
  revalidarBlog([apagado?.slug]);
  voltar("/admin/blog", "ok", "Artigo excluído");
}
