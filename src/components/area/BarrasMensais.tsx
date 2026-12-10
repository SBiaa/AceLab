import { formatNumero } from "@/lib/format";

const MES_CURTO = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

/**
 * Barras simples de uma série (pessoas alcançadas por mês). Uma cor só (magnitude);
 * o mês do relatório fica em destaque. Rótulo de valor em todas as barras (são poucas e o relatório é impresso),
 * e uma tabela escondida para leitor de tela.
 */
export function BarrasMensais({ dados, titulo }: { dados: { competencia: string; alcance: number }[]; titulo: string }) {
  const max = Math.max(...dados.map((d) => d.alcance), 1);
  const ultimo = dados.length - 1;
  return (
    <figure style={{ margin: 0 }}>
      <div className="a-bars" aria-hidden="true">
        {dados.map((d, i) => {
          const mes = MES_CURTO[Number(d.competencia.slice(5, 7)) - 1];
          return (
            <div key={d.competencia} className={`a-bars-col${i === ultimo ? " atual" : ""}`} title={`${mes}: ${formatNumero(d.alcance)} pessoas`}>
              <span className="a-bars-val">{d.alcance > 0 ? formatNumero(d.alcance) : "—"}</span>
              <span className="a-bars-track">
                <span className="a-bars-bar" style={{ height: `${(d.alcance / max) * 100}%` }} />
              </span>
              <span className="a-bars-lbl">{mes}</span>
            </div>
          );
        })}
      </div>
      <table className="sr-only">
        <caption>{titulo}</caption>
        <thead>
          <tr>
            <th>Mês</th>
            <th>Pessoas alcançadas</th>
          </tr>
        </thead>
        <tbody>
          {dados.map((d) => (
            <tr key={d.competencia}>
              <td>{d.competencia.slice(0, 7)}</td>
              <td>{formatNumero(d.alcance)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
