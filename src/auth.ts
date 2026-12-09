import NextAuth, { type DefaultSession } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { eq } from "drizzle-orm";
import { getOrm, usuarios, type Papel } from "@/db";
import { conferirSenha } from "@/lib/senha";

declare module "next-auth" {
  interface Session {
    user: { id: string; papel: Papel } & DefaultSession["user"];
  }
}

/**
 * Login por e-mail e senha. A sessão é um cookie assinado (JWT) com só o id do usuário;
 * o papel (admin/cliente/lead) é relido do banco a cada leitura, então mudar o papel
 * ou apagar o usuário vale na hora, sem esperar o cookie vencer.
 */
export const { handlers, auth, signIn, signOut } = NextAuth(() => ({
  trustHost: true,
  session: { strategy: "jwt", maxAge: 30 * 24 * 60 * 60 },
  pages: { signIn: "/entrar", error: "/entrar" },
  providers: [
    Credentials({
      credentials: { email: {}, senha: {} },
      async authorize(c) {
        const email = String(c?.email ?? "").trim().toLowerCase();
        const senha = String(c?.senha ?? "");
        if (!email || !senha || senha.length > 128) return null;
        const db = getOrm();
        const [u] = await db.select().from(usuarios).where(eq(usuarios.email, email)).limit(1);
        // Mesmo custo de tempo exista o e-mail ou não, e a mesma resposta (null) para os dois casos.
        const ok = await conferirSenha(senha, u?.senhaHash);
        if (!u || !ok) return null;
        await db.update(usuarios).set({ emailVerified: new Date() }).where(eq(usuarios.id, u.id)); // "último acesso"
        return { id: u.id, email: u.email, name: u.name };
      },
    }),
  ],
  callbacks: {
    jwt({ token, user }) {
      if (user?.id) token.sub = user.id;
      return token;
    },
    async session({ session, token }) {
      const id = token.sub;
      const [u] = id ? await getOrm().select({ papel: usuarios.papel }).from(usuarios).where(eq(usuarios.id, id)).limit(1) : [];
      if (!id || !u) return { expires: session.expires } as typeof session; // usuário apagado: sem sessão
      session.user.id = id;
      session.user.papel = u.papel;
      return session;
    },
  },
}));
