import { asc, eq } from "drizzle-orm";
import { getOrm, campanhas, empresas } from "@/db";
import type { Campanha } from "@/db/schema";
import { Card, EmptyState, Field, StatusPill } from "@/components/area/ui";
import { Msg } from "@/components/area/Msg";
import { centavosParaInput, formatDate } from "@/lib/format";
import { PLATAFORMA_LABEL } from "@/lib/metricas";
import { requireAdmin } from "@/server/session";
import { atualizarCampanha, criarCampanha } from "../actions-conteudo";

function CampanhaForm({
  c,
  empresasLista,
  action,
  botao,
}: {
  c?: Campanha;
  empresasLista: { id: string; nome: string }[];
  action: (fd: FormData) => Promise<void>;
  botao: string;
}) {
  return (
    <form action={action} className="a-form">
      {c && <input type="hidden" name="id" value={c.id} />}
      <Field label="Empresa" name="empresaId">
        <select name="empresaId" defaultValue={c?.empresaId ?? ""} required>
          <option value="" disabled>
            Escolha…
          </option>
          {empresasLista.map((e) => (
            <option key={e.id} value={e.id}>
              {e.nome}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Nome da campanha" name="nome" defaultValue={c?.nome} required />
      <Field label="Objetivo" name="objetivo" defaultValue={c?.objetivo} placeholder="Ex.: receber mais conversas no WhatsApp" />
      <div className="a-form inline">
        <Field label="Plataforma" name="plataforma">
          <select name="plataforma" defaultValue={c?.plataforma ?? "instagram"}>
            {Object.entries(PLATAFORMA_LABEL).map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Status" name="status" hint="“Planejada” ainda não aparece para o cliente">
          <select name="status" defaultValue={c?.status ?? "ativa"}>
            <option value="planejada">Planejada</option>
            <option value="ativa">Ativa</option>
            <option value="pausada">Pausada</option>
            <option value="encerrada">Encerrada</option>
          </select>
        </Field>
        <Field label="Verba (R$)" name="verba" defaultValue={c?.verbaCentavos != null ? centavosParaInput(c.verbaCentavos) : ""} />
      </div>
      <div className="a-form inline">
        <Field label="Início" name="inicio" type="date" defaultValue={c?.inicio} />
        <Field label="Fim" name="fim" type="date" defaultValue={c?.fim} />
      </div>
      <button className="a-btn" type="submit">
        {botao}
      </button>
    </form>
  );
}

export default async function CampanhasAdmin({ searchParams }: { searchParams: Promise<{ ok?: string; erro?: string }> }) {
  await requireAdmin();
  const { ok, erro } = await searchParams;
  const db = getOrm();
  const [lista, empresasLista] = await Promise.all([
    db.select({ c: campanhas, empresa: empresas.nome }).from(campanhas).innerJoin(empresas, eq(empresas.id, campanhas.empresaId)).orderBy(asc(empresas.nome), asc(campanhas.nome)),
    db.select({ id: empresas.id, nome: empresas.nome }).from(empresas).orderBy(asc(empresas.nome)),
  ]);
  return (
    <>
      <h1>Campanhas</h1>
      <Msg ok={ok} erro={erro} />
      <p className="a-muted">Os números de cada campanha são atualizados na Rotina semanal.</p>
      <Card>
        {lista.length === 0 ? (
          <EmptyState>Nenhuma campanha ainda ✦</EmptyState>
        ) : (
          <ul className="a-list">
            {lista.map(({ c, empresa }) => (
              <li key={c.id} className="a-item" style={{ display: "block" }}>
                <div className="a-row">
                  <div>
                    <strong>{c.nome}</strong> <span className="a-muted">· {empresa}</span>
                    <p className="a-hint">
                      {PLATAFORMA_LABEL[c.plataforma]} · {formatDate(c.inicio)} a {formatDate(c.fim)}
                    </p>
                  </div>
                  <StatusPill tone={c.status === "ativa" ? "ok" : c.status === "planejada" ? "wait" : "off"}>{c.status}</StatusPill>
                </div>
                <details className="a-det">
                  <summary>Editar</summary>
                  <div style={{ marginTop: 8 }}>
                    <CampanhaForm c={c} empresasLista={empresasLista} action={atualizarCampanha} botao="Salvar campanha" />
                  </div>
                </details>
              </li>
            ))}
          </ul>
        )}
      </Card>
      <Card soft>
        <details className="a-det" open={lista.length === 0}>
          <summary>+ Nova campanha</summary>
          <div style={{ marginTop: 12 }}>
            <CampanhaForm empresasLista={empresasLista} action={criarCampanha} botao="Criar campanha" />
          </div>
        </details>
      </Card>
    </>
  );
}
