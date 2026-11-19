import NextAuth, { type DefaultSession } from "next-auth";
import Resend from "next-auth/providers/resend";
import { DrizzleAdapter } from "@auth/drizzle-adapter";
import { and, eq, gt, sql } from "drizzle-orm";
import { getOrm, contas, sessoes, tokensVerificacao, usuarios, type Papel } from "@/db";

declare module "next-auth" {
  interface Session {
    user: { id: string; papel: Papel } & DefaultSession["user"];
  }
}

const MAX_TOKENS_ATIVOS = 5; // limite simples contra abuso de envio por e-mail
const VALIDADE_LINK_MIN = 15;

function emailHtml(url: string) {
  return `<!doctype html><html lang="pt-BR"><body style="margin:0;background:#f8f5fb;font-family:Arial,Helvetica,sans-serif;color:#241e2e">
<div style="max-width:480px;margin:0 auto;padding:32px 20px">
  <p style="font-size:28px;margin:0 0 8px;color:#32045B">✦ Ace</p>
  <h1 style="font-size:22px;margin:0 0 12px;color:#32045B">Seu link de acesso</h1>
  <p style="font-size:16px;line-height:1.5">Clique no botão abaixo para entrar na sua área. O link vale por ${VALIDADE_LINK_MIN} minutos e só funciona uma vez.</p>
  <p style="margin:28px 0"><a href="${url}" style="background:#32045B;color:#fff;text-decoration:none;padding:14px 24px;border-radius:999px;font-size:16px;font-weight:bold;display:inline-block">Entrar na minha área</a></p>
  <p style="font-size:13px;color:#5b5364;line-height:1.5">Se você não pediu esse acesso, é só ignorar este e-mail.</p>
</div></body></html>`;
}

export const { handlers, auth, signIn, signOut } = NextAuth(() => {
  const db = getOrm();
  return {
    trustHost: true,
    adapter: DrizzleAdapter(db, {
      usersTable: usuarios,
      accountsTable: contas,
      sessionsTable: sessoes,
      verificationTokensTable: tokensVerificacao,
    }),
    session: { strategy: "database", maxAge: 30 * 24 * 60 * 60 },
    pages: { signIn: "/entrar", verifyRequest: "/entrar/verifique", error: "/entrar" },
    providers: [
      Resend({
        apiKey: process.env.RESEND_API_KEY,
        from: process.env.EMAIL_FROM,
        maxAge: VALIDADE_LINK_MIN * 60,
        async sendVerificationRequest({ identifier: email, url, provider }) {
          // Só quem foi cadastrado pela Ace recebe link. Resposta idêntica para quem não existe
          // (a tela sempre diz "se o e-mail estiver cadastrado, enviamos o link").
          const [u] = await db.select({ id: usuarios.id }).from(usuarios).where(eq(usuarios.email, email)).limit(1);
          if (!u) return;

          const [{ n }] = await db
            .select({ n: sql<number>`count(*)::int` })
            .from(tokensVerificacao)
            .where(and(eq(tokensVerificacao.identifier, email), gt(tokensVerificacao.expires, new Date())));
          if (n > MAX_TOKENS_ATIVOS) return;

          if (!process.env.RESEND_API_KEY) {
            if (process.env.NODE_ENV === "production") throw new Error("RESEND_API_KEY não configurada");
            console.log(`\n[auth] Link de acesso para ${email} (modo desenvolvimento):\n${url}\n`);
            return;
          }
          const res = await fetch("https://api.resend.com/emails", {
            method: "POST",
            headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
            body: JSON.stringify({
              from: provider.from,
              to: email,
              subject: "Seu link de acesso à Ace",
              html: emailHtml(url),
              text: `Seu link de acesso (vale ${VALIDADE_LINK_MIN} minutos): ${url}`,
            }),
          });
          if (!res.ok) throw new Error(`Falha ao enviar e-mail: ${res.status}`);
        },
      }),
    ],
    callbacks: {
      async signIn({ user }) {
        // Na troca do link por sessão o usuário já precisa existir (cadastrado pela Ace).
        return Boolean(user?.id);
      },
      session({ session, user }) {
        session.user.id = user.id;
        session.user.papel = (user as { papel?: Papel }).papel ?? "cliente";
        return session;
      },
    },
  };
});
