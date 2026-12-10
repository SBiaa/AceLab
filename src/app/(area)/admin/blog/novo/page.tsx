import Link from "next/link";
import { Card, PageHeader } from "@/components/area/ui";
import { Msg } from "@/components/area/Msg";
import { ArtigoForm } from "@/components/area/ArtigoForm";
import { requireAdmin } from "@/server/session";
import { criarArtigo } from "../../actions-blog";

export default async function NovoArtigo({ searchParams }: { searchParams: Promise<{ erro?: string }> }) {
  await requireAdmin();
  const { erro } = await searchParams;
  return (
    <>
      <PageHeader titulo="Novo artigo" sub={<Link href="/admin/blog">← voltar para o blog</Link>} />
      <Msg erro={erro} />
      <Card>
        <ArtigoForm action={criarArtigo} />
      </Card>
    </>
  );
}
