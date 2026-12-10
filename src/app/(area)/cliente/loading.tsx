/** Esqueleto enquanto a página da área do cliente carrega os dados. */
export default function Carregando() {
  return (
    <div className="a-stack" aria-busy="true" aria-live="polite">
      <span className="sr-only">Carregando…</span>
      <div className="a-skel" style={{ height: 36, width: "min(320px, 70%)" }} />
      <div className="a-skel" style={{ height: 18, width: "min(480px, 90%)" }} />
      <div className="a-grid c2">
        <div className="a-skel" style={{ height: 150, borderRadius: 16 }} />
        <div className="a-skel" style={{ height: 150, borderRadius: 16 }} />
      </div>
      <div className="a-skel" style={{ height: 200, borderRadius: 16 }} />
    </div>
  );
}
