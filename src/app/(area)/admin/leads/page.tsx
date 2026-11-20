import Link from "next/link";
import { asc } from "drizzle-orm";
import { getOrm, empresas } from "@/db";
import { getDb } from "@/lib/db";
import { Card, EmptyState, StatusPill } from "@/components/area/ui";
import { Msg } from "@/components/area/Msg";
import { formatDate } from "@/lib/format";
import { listLeadsAdmin } from "@/server/dal-leads";
import { requireAdmin } from "@/server/session";
import { converterLead, marcarLead } from "../actions-leads";

const ORIGEM = { cadastro: "Cadastro", raio_x: "Raio-X", kit_google: "Kit Google" } as const;
const STATUS = { novo: { tone: "wait", label: "Novo" }, contatado: { tone: "ok", label: "Contatado" }, virou_cliente: { tone: "ok", label: "Virou cliente" } } as const;

const soDigitos = (s: string | null) => (s ?? "").replace(/\D/g, "");

export default async function LeadsAdmin({ searchParams }: { searchParams: Promise<{ ok?: string; erro?: string }> }) {
  const actor = await requireAdmin();
  const { ok, erro } = await searchParams;
  const db = getOrm();
  const [lista, empresasLista] = await Promise.all([
    listLeadsAdmin(db, actor),
    db.select({ id: empresas.id, nome: empresas.nome }).from(empresas).orderBy(asc(empresas.nome)),
  ]);

  // Briefings do funil /comecar (tabela funnel_leads), somente leitura
  let briefings: { id: string; name: string; phone: string; business_name: string | null; status: string; created_at: string }[] = [];
  try {
    briefings = (await getDb()`SELECT id, name, phone, business_name, status, created_at FROM funnel_leads ORDER BY created_at DESC LIMIT 20`) as typeof briefings;
  } catch {
    briefings = []; // tabela ainda não existe neste banco
  }

  return (
    <>
      <h1>Leads</h1>
      <p className="a-muted">Quem se cadastrou ou usou o Raio-X / Kit de avaliações. “Virar cliente” mantém o mesmo login e libera a área do cliente.</p>
      <Msg ok={ok} erro={erro} />
      <Card>
        {lista.length === 0 ? (
          <EmptyState>Nenhum lead ainda. Divulgue o link /raio-x ✦</EmptyState>
        ) : (
          <ul className="a-list">
            {lista.map(({ lead, nome, email, telefone, ultimoRaioX, kits }) => {
              const st = STATUS[lead.status];
              const zap = soDigitos(telefone);
              return (
                <li key={lead.id} className="a-item" style={{ display: "block" }}>
                  <div className="a-row">
                    <div>
                      <strong>{nome ?? email}</strong> <span className="a-muted">· {ORIGEM[lead.origem]}</span>
                      <p className="a-hint">
                        {email} · {formatDate(lead.criadoEm)}
                        {zap && (
                          <>
                            {" · "}
                            <a href={`https://wa.me/${zap.length <= 11 ? `55${zap}` : zap}`} target="_blank" rel="noopener noreferrer">
                              WhatsApp
                            </a>
                          </>
                        )}
                      </p>
                      {ultimoRaioX && (
                        <p className="a-hint">
                          Raio-X: <strong>{(ultimoRaioX.notaX10 / 10).toFixed(1).replace(".", ",")}</strong> · {ultimoRaioX.nomeNegocio}{" "}
                          <Link href={`/raio-x/${ultimoRaioX.id}`}>ver</Link>
                          {kits > 0 ? ` · ${kits} kit(s) de avaliações` : ""}
                        </p>
                      )}
                    </div>
                    <StatusPill tone={st.tone}>{st.label}</StatusPill>
                  </div>
                  {lead.status !== "virou_cliente" && (
                    <div className="a-row" style={{ justifyContent: "flex-start", gap: 8, marginTop: 8 }}>
                      <form action={marcarLead}>
                        <input type="hidden" name="id" value={lead.id} />
                        <input type="hidden" name="status" value={lead.status === "novo" ? "contatado" : "novo"} />
                        <button className="a-btn ghost sm" type="submit">
                          {lead.status === "novo" ? "Marcar como contatado" : "Voltar para novo"}
                        </button>
                      </form>
                      <details className="a-det">
                        <summary>Virar cliente</summary>
                        <form action={converterLead} className="a-form inline" style={{ marginTop: 8 }}>
                          <input type="hidden" name="id" value={lead.id} />
                          <label className="a-field">
                            Empresa
                            <select name="empresaId" required defaultValue="">
                              <option value="" disabled>
                                Escolha…
                              </option>
                              {empresasLista.map((e) => (
                                <option key={e.id} value={e.id}>
                                  {e.nome}
                                </option>
                              ))}
                            </select>
                          </label>
                          <button className="a-btn sm" type="submit">
                            Converter e convidar
                          </button>
                        </form>
                        {empresasLista.length === 0 && <p className="a-hint">Crie a empresa antes em Empresas.</p>}
                      </details>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      {briefings.length > 0 && (
        <Card>
          <div className="a-stack">
            <h2>Briefings do /comecar (últimos 20)</h2>
            <ul className="a-list">
              {briefings.map((b) => (
                <li key={b.id} className="a-item">
                  <div>
                    <strong>{b.name}</strong>
                    {b.business_name ? <span className="a-muted"> · {b.business_name}</span> : null}
                    <p className="a-hint">
                      {formatDate(b.created_at)} · {b.status.replace(/_/g, " ")}
                      {soDigitos(b.phone) && (
                        <>
                          {" · "}
                          <a href={`https://wa.me/${soDigitos(b.phone).length <= 11 ? `55${soDigitos(b.phone)}` : soDigitos(b.phone)}`} target="_blank" rel="noopener noreferrer">
                            WhatsApp
                          </a>
                        </>
                      )}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </Card>
      )}
    </>
  );
}
