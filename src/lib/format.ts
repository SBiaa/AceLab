const TZ = "America/Sao_Paulo";

/** 123456 (centavos) -> "R$ 1.234,56" */
export function formatBRL(centavos: number): string {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(centavos / 100);
}

/** "2026-11-05" ou Date -> "05/11/2026" */
export function formatDate(value: string | Date | null | undefined): string {
  if (!value) return "—";
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [y, m, d] = value.split("-");
    return `${d}/${m}/${y}`;
  }
  return new Intl.DateTimeFormat("pt-BR", { timeZone: TZ, day: "2-digit", month: "2-digit", year: "numeric" }).format(
    new Date(value)
  );
}

/** "2026-11-01" -> "novembro de 2026" */
export function formatCompetencia(value: string): string {
  const [y, m] = value.split("-").map(Number);
  return new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC", month: "long", year: "numeric" }).format(
    new Date(Date.UTC(y, m - 1, 1))
  );
}

/** Hoje (data civil em São Paulo) como "YYYY-MM-DD". */
export function hojeISO(now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
  return parts; // en-CA => YYYY-MM-DD
}

/** Primeiro dia do mês (competência) de uma data ISO. */
export function competenciaDe(iso: string): string {
  return `${iso.slice(0, 7)}-01`;
}

/** Vencimento = dia `dia` da competência, limitado ao último dia do mês. */
export function vencimentoDaCompetencia(competencia: string, dia: number): string {
  const [y, m] = competencia.split("-").map(Number);
  const ultimo = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return `${competencia.slice(0, 8)}${String(Math.min(Math.max(dia, 1), ultimo)).padStart(2, "0")}`;
}

/** "1.234,56" / "1234.56" / "R$ 1.234,56" -> 123456 centavos. Retorna null se inválido. */
export function parseBRLToCentavos(input: string): number | null {
  const clean = input.replace(/[^\d,.-]/g, "");
  if (!clean) return null;
  const normalized = clean.includes(",") ? clean.replace(/\./g, "").replace(",", ".") : clean;
  const n = Number(normalized);
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) : null;
}

/** Centavos -> "1234,56" para preencher campos de formulário. */
export function centavosParaInput(centavos: number): string {
  return (centavos / 100).toFixed(2).replace(".", ",");
}

/** "?mes=2026-11" -> "2026-11-01". Qualquer valor inválido cai no mês atual. */
export function competenciaDoParam(mes: string | undefined | null): string {
  return mes && /^\d{4}-(0[1-9]|1[0-2])$/.test(mes) ? `${mes}-01` : competenciaDe(hojeISO());
}

/** Soma `n` meses a uma competência. */
export function somarMeses(competencia: string, n: number): string {
  const [y, m] = competencia.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1 + n, 1)).toISOString().slice(0, 10);
}

/** 12345 -> "12.345" */
export function formatNumero(n: number): string {
  return new Intl.NumberFormat("pt-BR").format(n);
}
