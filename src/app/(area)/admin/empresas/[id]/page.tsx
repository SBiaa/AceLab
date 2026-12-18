import { notFound } from "next/navigation";
import { asc, desc, eq, inArray } from "drizzle-orm";
import { getOrm, assinaturaExtras, assinaturas, empresaUsuarios, empresas, faturas, planos, usuarios } from "@/db";
import type { Assinatura } from "@/db/schema";
import { Card, EmptyState, Field, StatusPill } from "@/components/area/ui";
import { FaturaAdminRow } from "@/components/area/FaturaAdminRow";
import { Msg } from "@/components/area/Msg";
import { centavosParaInput, formatBRL, formatDate, hojeISO } from "@/lib/format";
import { TIPOS_ORDEM, TIPO_LABEL } from "@/lib/plano-itens";
import { statusDaFatura } from "@/server/dal";
import { requireAdmin } from "@/server/session";
import {
  adicionarExtra,
  atualizarAssinatura,
  atualizarEmpresa,
  convidarUsuario,
  criarAssinatura,
  desvincularUsuario,
  reenviarConvite,
  removerExtra,
} from "../../actions";

const UUID = /^[0-9a-f-]{36}$/i;

type PlanoOpt = { id: string; nome: string; precoMensalCentavos: number };

function AssinaturaCampos({ a, planosLista }: { a?: Assinatura; planosLista: PlanoOpt[] }) {
  return (
    <>
      <Field label="Plano" name="planoId" hint="“Acordo personalizado” = sem plano fixo">
        <select name="planoId" defaultValue={a?.planoId ?? ""}>
          <option value="">Acordo personalizado</option>
          {planosLista.map((p) => (
            <option key={p.id} value={p.id}>
              {p.nome} — {formatBRL(p.precoMensalCentavos)}
            </option>
          ))}
        </select>
      </Field>
      <div className="a-form inline">
        <Field label="Valor acordado (R$/mês)" name="valor" defaultValue={centavosParaInput(a?.valorAcordadoCentavos ?? 0)} required />
        <Field label="Dia do vencimento" name="diaVencimento" type="number" defaultValue={a?.diaVencimento ?? 10} required />
        <Field label="Início" name="inicio" type="date" defaultValue={a?.inicio ?? hojeISO()} required />
        <Field label="Fim (opcional)" name="fim" type="date" defaultValue={a?.fim} />
      </div>
      <Field label="Status" name="status">
        <select name="status" defaultValue={a?.status ?? "ativa"}>
          <option value="ativa">Ativa</option>
          <option value="teste">Teste</option>
          <option value="pausada">Pausada</option>
          <option value="encerrada">Encerrada</option>
        </select>
      </Field>
      <Field label="Condição especial" name="condicaoEspecial" defaultValue={a?.condicaoEspecial} hint="Aparece para o cliente na tela “Meu plano”." />
      <Field label="Link do contrato (PDF)" name="contratoUrl" defaultValue={a?.contratoUrl} hint="Começa com https://" />
    </>
  );
}

export default async function EmpresaDetalhe({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ok?: string; erro?: string }>;
}) {
  await requireAdmin();
  const [{ id }, { ok, erro }] = await Promise.all([params, searchParams]);
  if (!UUID.test(id)) notFound();
  const db = getOrm();
  const [e] = await db.select().from(empresas).where(eq(empresas.id, id)).limit(1);
  if (!e) notFound();

  const [users, subs, planosLista] = await Promise.all([
    db
      .select({ id: usuarios.id, nome: usuarios.name, email: usuarios.email, convidadoEm: usuarios.convidadoEm, ultimoAcesso: usuarios.emailVerified })
      .from(empresaUsuarios)
      .innerJoin(usuarios, eq(usuarios.id, empresaUsuarios.usuarioId))
      .where(eq(empresaUsuarios.empresaId, id)),
    db.select().from(assinaturas).where(eq(assinaturas.empresaId, id)).orderBy(desc(assinaturas.inicio)),
    db.select({ id: planos.id, nome: planos.nome, precoMensalCentavos: planos.precoMensalCentavos }).from(planos).orderBy(asc(planos.ordem)),
  ]);
  const extras = subs.length ? await db.select().from(assinaturaExtras).where(inArray(assinaturaExtras.assinaturaId, subs.map((x) => x.id))) : [];
  const faturasRows = await db
    .select({ f: faturas })
    .from(faturas)
    .innerJoin(assinaturas, eq(assinaturas.id, faturas.assinaturaId))
    .where(eq(assinaturas.empresaId, id))
    .orderBy(desc(faturas.competencia));
  const back = `/admin/empresas/${id}`;

  return (
    <>
      <h1>{e.nome}</h1>
      <Msg ok={ok} erro={erro} />

      <Card>
        <details className="a-det" open>
          <summary>Dados da empresa</summary>
          <form action={atualizarEmpresa} className="a-form" style={{ marginTop: 12 }}>
            <input type="hidden" name="id" value={e.id} />
            <Field label="Nome" name="nome" defaultValue={e.nome} required />
            <Field label="Segmento" name="segmento" defaultValue={e.segmento} />
            <Field label="Instagram" name="instagram" defaultValue={e.instagram} />
            <Field label="Link do Google" name="googleUrl" defaultValue={e.googleUrl} />
            <Field label="WhatsApp" name="whatsapp" defaultValue={e.whatsapp} />
            <Field label="Status" name="status">
              <select name="status" defaultValue={e.status}>
                <option value="ativa">Ativa</option>
                <option value="pausada">Pausada</option>
                <option value="encerrada">Encerrada</option>
              </select>
            </Field>
            <button className="a-btn" type="submit">
              Salvar
            </button>
          </form>
        </details>
      </Card>

      <Card>
        <div className="a-stack">
          <h2>Usuários com acesso</h2>
          {users.length === 0 ? (
            <EmptyState>Ninguém com acesso ainda. Convide o dono do negócio abaixo ✦</EmptyState>
          ) : (
            <ul className="a-list">
              {users.map((u) => (
                <li key={u.id} className="a-item">
                  <div>
                    <strong>{u.nome ?? u.email}</strong>
                    <p className="a-hint">
                      {u.email} · {u.ultimoAcesso ? `já entrou (${formatDate(u.ultimoAcesso)})` : u.convidadoEm ? `convite enviado em ${formatDate(u.convidadoEm)}` : "sem convite enviado"}
                    </p>
                  </div>
                  <div className="a-row" style={{ gap: 8 }}>
                    <form action={reenviarConvite}>
                      <input type="hidden" name="empresaId" value={e.id} />
                      <input type="hidden" name="usuarioId" value={u.id} />
                      <button className="a-btn ghost sm" type="submit">
                        Reenviar convite
                      </button>
                    </form>
                    <form action={desvincularUsuario}>
                      <input type="hidden" name="empresaId" value={e.id} />
                      <input type="hidden" name="usuarioId" value={u.id} />
                      <button className="a-btn danger sm" type="submit">
                        Remover
                      </button>
                    </form>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <form action={convidarUsuario} className="a-form inline">
            <input type="hidden" name="empresaId" value={e.id} />
            <Field label="Nome" name="nome" />
            <Field label="E-mail" name="email" type="email" required />
            <Field label="Telefone" name="telefone" />
            <button className="a-btn ghost sm" type="submit">
              Convidar por e-mail
            </button>
          </form>
        </div>
      </Card>

      <Card>
        <div className="a-stack">
          <h2>Assinaturas</h2>
          {subs.length === 0 && <EmptyState>Nenhuma assinatura. Crie a primeira abaixo.</EmptyState>}
          {subs.map((a) => {
            const meusExtras = extras.filter((x) => x.assinaturaId === a.id);
            const nomePlano = planosLista.find((p) => p.id === a.planoId)?.nome ?? "Personalizado";
            return (
              <details key={a.id} className="a-det" open={subs.length === 1}>
                <summary>
                  {nomePlano} — {formatBRL(a.valorAcordadoCentavos)}/mês&nbsp;
                  <StatusPill tone={a.status === "ativa" ? "ok" : a.status === "teste" ? "wait" : "off"}>{a.status}</StatusPill>
                </summary>
                <form action={atualizarAssinatura} className="a-form" style={{ marginTop: 12 }}>
                  <input type="hidden" name="id" value={a.id} />
                  <input type="hidden" name="empresaId" value={e.id} />
                  <AssinaturaCampos a={a} planosLista={planosLista} />
                  <button className="a-btn sm" type="submit">
                    Salvar assinatura
                  </button>
                </form>

                <div className="a-stack" style={{ marginTop: 16 }}>
                  <h3>Extras (fora do plano)</h3>
                  {meusExtras.length === 0 ? (
                    <p className="a-hint">Nenhum extra contratado.</p>
                  ) : (
                    <ul className="a-list">
                      {meusExtras.map((x) => (
                        <li key={x.id} className="a-item">
                          <span>
                            {x.quantidade}× {TIPO_LABEL[x.tipo]} — {formatBRL(x.valorCentavos)}
                            {x.descricao ? ` (${x.descricao})` : ""}
                          </span>
                          <form action={removerExtra}>
                            <input type="hidden" name="extraId" value={x.id} />
                            <input type="hidden" name="empresaId" value={e.id} />
                            <button className="a-btn danger sm" type="submit">
                              Remover
                            </button>
                          </form>
                        </li>
                      ))}
                    </ul>
                  )}
                  <form action={adicionarExtra} className="a-form inline">
                    <input type="hidden" name="assinaturaId" value={a.id} />
                    <input type="hidden" name="empresaId" value={e.id} />
                    <Field label="Tipo" name="tipo">
                      <select name="tipo" required defaultValue="">
                        <option value="" disabled>
                          Escolha…
                        </option>
                        {TIPOS_ORDEM.map((t) => (
                          <option key={t} value={t}>
                            {TIPO_LABEL[t]}
                          </option>
                        ))}
                      </select>
                    </Field>
                    <Field label="Quantidade" name="quantidade" type="number" defaultValue={1} />
                    <Field label="Valor (R$)" name="valor" defaultValue="0,00" />
                    <Field label="Descrição" name="descricao" />
                    <button className="a-btn sm" type="submit">
                      Adicionar extra
                    </button>
                  </form>
                </div>
              </details>
            );
          })}
          <details className="a-det" open={subs.length === 0}>
            <summary>+ Nova assinatura</summary>
            <form action={criarAssinatura} className="a-form" style={{ marginTop: 12 }}>
              <input type="hidden" name="empresaId" value={e.id} />
              <AssinaturaCampos planosLista={planosLista} />
              <button className="a-btn" type="submit">
                Criar assinatura
              </button>
            </form>
          </details>
        </div>
      </Card>

      <Card>
        <div className="a-stack">
          <h2>Faturas</h2>
          {faturasRows.length === 0 ? (
            <EmptyState>Sem faturas. Use “Gerar faturas do mês” no Resumo.</EmptyState>
          ) : (
            <ul className="a-list">
              {faturasRows.map(({ f }) => (
                <FaturaAdminRow
                  key={f.id}
                  voltar={back}
                  f={{
                    id: f.id,
                    competencia: f.competencia,
                    descricao: f.descricao,
                    valorCentavos: f.valorCentavos,
                    vencimento: f.vencimento,
                    status: statusDaFatura(f),
                    pagoEm: f.pagoEm,
                    pixCopiaCola: f.pixCopiaCola,
                    comprovanteUrl: f.comprovanteUrl,
                  }}
                />
              ))}
            </ul>
          )}
        </div>
      </Card>
    </>
  );
}
