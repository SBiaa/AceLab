/**
 * Validação do link do perfil no Google usado no Kit de avaliações.
 * Aceita os formatos comuns de compartilhamento; recusa qualquer outro endereço (evita QR para sites estranhos).
 */
const HOSTS = [
  "g.page",
  "g.co",
  "goo.gl",
  "maps.app.goo.gl",
  "share.google",
  "search.google.com",
  "maps.google.com",
  "www.google.com",
  "google.com",
];

export type LinkGoogle = { ok: true; url: string } | { ok: false; erro: string };

export function validarLinkGoogle(entrada: string): LinkGoogle {
  const bruto = entrada.trim();
  if (!bruto) return { ok: false, erro: "Cole o link do seu perfil no Google." };
  let u: URL;
  try {
    u = new URL(/^https?:\/\//i.test(bruto) ? bruto : `https://${bruto}`);
  } catch {
    return { ok: false, erro: "Esse link não parece válido. Copie de novo no Google Maps." };
  }
  if (u.protocol !== "https:" && u.protocol !== "http:") return { ok: false, erro: "O link precisa começar com https://" };
  const host = u.hostname.toLowerCase();
  if (!HOSTS.includes(host)) return { ok: false, erro: "Esse não parece um link do Google. Abra seu perfil no Google Maps e use Compartilhar." };
  // google.com só vale para Maps / avaliações
  if ((host === "www.google.com" || host === "google.com") && !/^\/(maps|search|local)/.test(u.pathname)) {
    return { ok: false, erro: "Esse link do Google não é de um perfil. Abra seu perfil no Google Maps e use Compartilhar." };
  }
  u.protocol = "https:";
  return { ok: true, url: u.toString().slice(0, 600) };
}
