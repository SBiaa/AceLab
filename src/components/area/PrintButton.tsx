"use client";

export function PrintButton() {
  return (
    <button type="button" className="a-btn ghost sm" onClick={() => window.print()}>
      Imprimir / salvar em PDF
    </button>
  );
}
