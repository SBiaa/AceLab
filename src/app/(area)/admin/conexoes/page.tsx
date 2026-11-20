import { asc } from "drizzle-orm";
import { getOrm, empresas } from "@/db";
import { Card, EmptyState, Field, StatusPill } from "@/components/area/ui";
import { Msg } from "@/components/area/Msg";
import { formatDate } from "@/lib/format";
import { listConexoes } from "@/server/dal-meta";
import { requireAdmin } from "@/server/session";
import { conectar, desconectar, sincronizar } from "../actions-meta";

export default async function ConexoesAdmin({ searchParams }: { searchParams: Promise<{ ok?: string; erro?: string }> }) {
  const admin = await requireAdmin();
  const { ok, erro } = await searchParams;
  const db = getOrm();
  const [lista, conexoes] = await Promise.all([
    db.select({ id: empresas.id, nome: empresas.nome }).from(empresas).orderBy(asc(empresas.nome)),
    listConexoes(db, admin),
  ]);
  const porEmpresa = new Map(conexoes.map((c) => [c.empresaId, c]));

  return (
    <>
      <h1>Conexões com o Instagram</h1>
      <Msg ok={ok} erro={erro} />
      <p className="a-muted">
        Conectando, os números dos posts (alcance, curtidas, salvamentos…) e os seguidores do mês entram sozinhos. A Rotina semanal continua
        valendo para o que a API não entrega (como cliques no link).
      </p>
      {lista.length === 0 && <EmptyState>Cadastre uma empresa primeiro.</EmptyState>}
      {lista.map((e) => {
        const c = porEmpresa.get(e.id);
        return (
          <Card key={e.id}>
            <h2>{e.nome}</h2>
            {c ? (
              <div className="a-stack">
                <p>
                  <StatusPill tone={c.status === "ativa" ? "ok" : "late"}>{c.status === "ativa" ? "Conectado" : "Com problema"}</StatusPill>{" "}
                  {c.igUsername ? `@${c.igUsername}` : c.igUserId} · última sincronização: {c.ultimaSincronizacao ? formatDate(c.ultimaSincronizacao) : "nunca"}
                </p>
                {c.ultimoErro && <p className="a-msg err">{c.ultimoErro}</p>}
                <div className="a-row" style={{ justifyContent: "flex-start", gap: 12 }}>
                  <form action={sincronizar}>
                    <input type="hidden" name="empresaId" value={e.id} />
                    <button className="a-btn sm" type="submit">Sincronizar agora</button>
                  </form>
                  <form action={desconectar}>
                    <input type="hidden" name="empresaId" value={e.id} />
                    <button className="a-btn sm ghost" type="submit">Desconectar</button>
                  </form>
                </div>
              </div>
            ) : (
              <p className="a-muted">Ainda não conectado.</p>
            )}
            <details style={{ marginTop: 12 }}>
              <summary>{c ? "Trocar o token" : "Conectar"}</summary>
              <form action={conectar} className="a-form">
                <input type="hidden" name="empresaId" value={e.id} />
                <Field label="ID da conta do Instagram" name="igUserId" required defaultValue={c?.igUserId} />
                <Field label="Token de acesso" name="token" type="password" required />
                <button className="a-btn" type="submit">Testar e salvar</button>
              </form>
            </details>
          </Card>
        );
      })}
    </>
  );
}
