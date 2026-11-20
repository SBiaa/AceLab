/**
 * Aviso por e-mail para a Bia (melhor esforço: nunca derruba a ação do cliente).
 * Precisa de RESEND_API_KEY, EMAIL_FROM e ADMIN_EMAIL; sem isso só registra no log e o contador no painel continua valendo.
 */
export async function avisarAdmin(assunto: string, texto: string): Promise<void> {
  const to = process.env.ADMIN_EMAIL;
  const key = process.env.RESEND_API_KEY;
  if (!to || !key || !process.env.EMAIL_FROM) {
    console.log(`[aviso admin] ${assunto} — ${texto}`);
    return;
  }
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: process.env.EMAIL_FROM, to, subject: assunto, text: texto }),
    });
    if (!res.ok) console.error("Falha ao avisar admin", res.status);
  } catch (err) {
    console.error("Falha ao avisar admin", err);
  }
}
