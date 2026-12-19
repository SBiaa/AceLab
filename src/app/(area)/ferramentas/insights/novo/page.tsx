import Link from "next/link";
import { getOrm } from "@/db";
import { Toast } from "@/components/area/Toast";
import { Card, EmptyState, PageHeader } from "@/components/area/ui";
import { listPerfis } from "@/server/dal-insights";
import { requireFerramenta } from "@/server/session";
import { registrarPost } from "../actions";
import { PostInsightsForm } from "../PostInsightsForm";

export default async function NovoPostPage({ searchParams }: { searchParams: Promise<{ perfil?: string }> }) {
  const actor = await requireFerramenta("insights");
  const [{ perfil }, perfis] = await Promise.all([searchParams, listPerfis(getOrm(), actor)]);
  return (
    <>
      <Toast />
      <PageHeader titulo="Registrar post" sub="Abra os insights do post na rede social e copie os números aqui." />
      <Card>
        {perfis.length === 0 ? (
          <EmptyState>
            Primeiro, cadastre a rede que você quer acompanhar.{" "}
            <Link className="a-btn sm" href="/ferramentas/insights/perfis">
              Adicionar rede
            </Link>
          </EmptyState>
        ) : (
          <PostInsightsForm perfis={perfis} perfilPadrao={perfil} action={registrarPost} />
        )}
      </Card>
    </>
  );
}
