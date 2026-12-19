import { BarrasMensais } from "@/components/area/BarrasMensais";
import { Card, StatTile } from "@/components/area/ui";
import { formatDate, formatNumero } from "@/lib/format";
import { DIAS, FAIXAS, interacoes, REDE_LABEL, taxaEngajamento, type Grupo, type Resumo } from "@/lib/insights";
import { POST_TIPO_LABEL } from "@/lib/metricas";
import type { carregarPainel } from "./dados";

type Painel = Awaited<ReturnType<typeof carregarPainel>>;

const pct = (x: number | null) => (x === null ? "—" : `${(x * 100).toFixed(1).replace(".", ",")}%`);

function Tabela<K extends string | number>({ titulo, grupos, nome }: { titulo: string; grupos: Grupo<K>[]; nome: (g: K) => string }) {
  if (grupos.length === 0) return null;
  return (
    <div className="a-table-wrap">
      <table className="a-table">
        <caption className="a-label" style={{ textAlign: "left", paddingBottom: 6 }}>
          {titulo}
        </caption>
        <thead>
          <tr>
            <th scope="col"> </th>
            <th scope="col">Posts</th>
            <th scope="col">Alcance médio</th>
            <th scope="col">Engajamento</th>
          </tr>
        </thead>
        <tbody>
          {grupos.map((g) => (
            <tr key={String(g.grupo)}>
              <th scope="row" style={{ textAlign: "left", fontWeight: 600 }}>
                {nome(g.grupo)}
              </th>
              <td>{g.posts}</td>
              <td>{formatNumero(g.alcanceMedio)}</td>
              <td>{pct(g.taxa)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Numeros({ r, variacaoAlcance, dias }: { r: Resumo; variacaoAlcance: number | null; dias: number }) {
  return (
    <div className="a-metricas">
      <StatTile label="Posts registrados" value={formatNumero(r.posts)} />
      <StatTile label="Pessoas alcançadas" value={formatNumero(r.alcance)}>
        {variacaoAlcance !== null && (
          <span className={`a-delta ${variacaoAlcance >= 0 ? "up" : "down"}`}>
            <span aria-hidden="true">{variacaoAlcance >= 0 ? "↑" : "↓"}</span> {Math.abs(variacaoAlcance)}%
            <span className="a-delta-txt"> vs. os {dias} dias anteriores</span>
          </span>
        )}
      </StatTile>
      <StatTile label="Alcance médio por post" value={formatNumero(r.alcanceMedio)} />
      <StatTile label="Engajamento" value={pct(r.taxa)}>
        <span className="a-hint">Das pessoas alcançadas, quantas curtiram, comentaram, salvaram ou enviaram.</span>
      </StatTile>
      <StatTile label="Interações" value={formatNumero(r.interacoes)} />
      <StatTile label="Novos seguidores" value={formatNumero(r.seguidoresGanhos)} />
    </div>
  );
}

export function Resultados({ p }: { p: Painel }) {
  return (
    <>
      <Card>
        <Numeros r={p.resumo} variacaoAlcance={p.variacaoAlcance} dias={p.dias} />
      </Card>

      <Card soft>
        <div className="a-stack">
          <h2>O que seus números mostram</h2>
          <ul className="a-list">
            {p.frases.map((f) => (
              <li key={f}>✦ {f}</li>
            ))}
          </ul>
        </div>
      </Card>

      {p.posts.length > 0 && (
        <>
          <Card>
            <div className="a-stack">
              <h2>Pessoas alcançadas por mês</h2>
              <BarrasMensais dados={p.mensal} titulo="Pessoas alcançadas por mês" />
            </div>
          </Card>

          <Card>
            <div className="a-stack">
              <h2>Melhores posts do período</h2>
              <ul className="a-list">
                {p.melhores.map((m) => (
                  <li key={m.id} className="a-item">
                    <div>
                      <strong>{m.tema || POST_TIPO_LABEL[m.formato]}</strong>
                      <p className="a-hint">
                        {POST_TIPO_LABEL[m.formato]} · {formatDate(m.publicadoEm)} · {formatNumero(m.alcance)} pessoas · {formatNumero(interacoes(m))} interações
                      </p>
                    </div>
                    <span className="a-pill info">{pct(taxaEngajamento(m))}</span>
                  </li>
                ))}
              </ul>
            </div>
          </Card>

          <Card>
            <div className="a-stack">
              <Tabela titulo="Por formato" grupos={p.formatos} nome={(g) => POST_TIPO_LABEL[g]} />
              <Tabela titulo="Por dia da semana" grupos={p.dias_} nome={(g) => DIAS[g][0].toUpperCase() + DIAS[g].slice(1)} />
              <Tabela titulo="Por horário" grupos={p.faixas} nome={(g) => FAIXAS[g][0].toUpperCase() + FAIXAS[g].slice(1)} />
            </div>
          </Card>
        </>
      )}
    </>
  );
}

export function nomePerfil(p: Painel) {
  return p.perfil ? `${REDE_LABEL[p.perfil.rede]} · ${p.perfil.arroba}` : "Todas as redes";
}
