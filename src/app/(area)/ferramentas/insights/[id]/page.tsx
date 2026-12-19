import { notFound } from "next/navigation";
import { getOrm } from "@/db";
import { SubmitButton } from "@/components/area/SubmitButton";
import { Toast } from "@/components/area/Toast";
import { Card, PageHeader } from "@/components/area/ui";
import { getPostInsights, listPerfis } from "@/server/dal-insights";
import { requireFerramenta } from "@/server/session";
import { apagarPost, editarPost } from "../actions";
import { PostInsightsForm } from "../PostInsightsForm";

export default async function EditarPostPage({ params }: { params: Promise<{ id: string }> }) {
  const actor = await requireFerramenta("insights");
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const db = getOrm();
  const [post, perfis] = await Promise.all([getPostInsights(db, actor, id), listPerfis(db, actor)]);
  if (!post) notFound();
  return (
    <>
      <Toast />
      <PageHeader titulo="Editar post" sub="Os números mudam nos primeiros dias: volte aqui para atualizar." />
      <Card>
        <PostInsightsForm perfis={perfis} post={post} action={editarPost} />
      </Card>
      <form action={apagarPost}>
        <input type="hidden" name="id" value={post.id} />
        <SubmitButton className="a-btn danger sm" pendente="Apagando…">
          Apagar este post
        </SubmitButton>
      </form>
    </>
  );
}
