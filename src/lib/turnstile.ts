/**
 * Verificação anti-robô (Cloudflare Turnstile).
 * - Com TURNSTILE_SECRET_KEY: valida o token no servidor da Cloudflare.
 * - Sem a chave em desenvolvimento: libera (para testar localmente).
 * - Sem a chave em PRODUÇÃO: recusa (falha fechada), para nunca abrir o cadastro sem proteção.
 */
export async function verificarTurnstile(token: string | null, ip: string | null): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) {
    if (process.env.NODE_ENV === "production") {
      console.error("TURNSTILE_SECRET_KEY não configurada: cadastro público bloqueado.");
      return false;
    }
    return true;
  }
  if (!token) return false;
  try {
    const body = new URLSearchParams({ secret, response: token });
    if (ip) body.set("remoteip", ip);
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body });
    if (!res.ok) return false;
    const json = (await res.json()) as { success?: boolean };
    return json.success === true;
  } catch (err) {
    console.error("Falha ao verificar Turnstile", err);
    return false;
  }
}
