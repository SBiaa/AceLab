/** Só aceita voltar para dentro da área (evita redirecionamento para sites externos). */
export function destinoSeguro(v: unknown): string | null {
  const s = typeof v === "string" ? v : "";
  return /^\/(cliente|admin|lead|raio-x)(\/[\w\-/]*)?$/.test(s) ? s : null;
}
