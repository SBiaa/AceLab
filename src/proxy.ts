import { NextResponse, type NextRequest } from "next/server";

/**
 * Filtro OTIMISTA: só olha se existe cookie de sessão para mandar visitante sem login para /entrar.
 * A segurança de verdade (papel e vínculo com a empresa) é checada no servidor, na camada de dados
 * (src/server/dal.ts) e em requireAdmin()/requireCliente().
 */
export function proxy(req: NextRequest) {
  if (req.nextUrl.pathname === "/raio-x/enviado") return NextResponse.next(); // página pública de "veja seu e-mail"
  const temSessao =
    req.cookies.has("authjs.session-token") || req.cookies.has("__Secure-authjs.session-token");
  if (!temSessao) {
    const url = new URL("/entrar", req.url);
    url.searchParams.set("voltar", req.nextUrl.pathname);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

// /raio-x (formulário) e /raio-x/enviado são públicos; o resultado (/raio-x/<id>) exige login.
export const config = { matcher: ["/cliente/:path*", "/admin/:path*", "/lead/:path*", "/comunidade/:path*", "/raio-x/:id"] };
