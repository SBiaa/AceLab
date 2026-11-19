import Link from "next/link";
import { asc } from "drizzle-orm";
import { getOrm, empresas } from "@/db";
import { Card, EmptyState, Field, StatusPill } from "@/components/area/ui";
import { Msg } from "@/components/area/Msg";
import { requireAdmin } from "@/server/session";
import { criarEmpresa } from "../actions";

export default async function EmpresasPage({ searchParams }: { searchParams: Promise<{ ok?: string; erro?: string }> }) {
  await requireAdmin();
  const { ok, erro } = await searchParams;
  const lista = await getOrm().select().from(empresas).orderBy(asc(empresas.nome));

  return (
    <>
      <h1>Empresas</h1>
      <Msg ok={ok} erro={erro} />
      <Card>
        {lista.length === 0 ? (
          <EmptyState>Nenhuma empresa ainda. Cadastre a primeira abaixo ✦</EmptyState>
        ) : (
          <ul className="a-list">
            {lista.map((e) => (
              <li key={e.id} className="a-item">
                <div>
                  <Link href={`/admin/empresas/${e.id}`}>
                    <strong>{e.nome}</strong>
                  </Link>
                  <p className="a-hint">{e.segmento ?? "—"}</p>
                </div>
                <StatusPill tone={e.status === "ativa" ? "ok" : "off"}>{e.status}</StatusPill>
              </li>
            ))}
          </ul>
        )}
      </Card>
      <Card soft>
        <details className="a-det" open={lista.length === 0}>
          <summary>+ Nova empresa</summary>
          <form action={criarEmpresa} className="a-form" style={{ marginTop: 12 }}>
            <Field label="Nome" name="nome" required />
            <Field label="Segmento" name="segmento" placeholder="Ex.: padaria, clínica…" />
            <Field label="Instagram" name="instagram" placeholder="@perfil" />
            <Field label="Link do Google" name="googleUrl" />
            <Field label="WhatsApp" name="whatsapp" />
            <button className="a-btn" type="submit">
              Criar empresa
            </button>
          </form>
        </details>
      </Card>
    </>
  );
}
