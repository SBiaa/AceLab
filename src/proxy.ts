import { NextResponse, type NextRequest } from "next/server";

/**
 * Filtro OTIMISTA: só olha se existe cookie de sessão para mandar visitante sem login para /entrar.
 * A segurança de verdade (papel e vínculo com a empresa) é checada no servidor, na camada de dados
 * (src/server/dal.ts) e em requireAdmin()/requireCliente().
 */
export function proxy(req: NextRequest) {
  const temSessao =
    req.cookies.has("authjs.session-token") || req.cookies.has("__Secure-authjs.session-token");
  if (!temSessao) {
    const url = new URL("/entrar", req.url);
    url.searchParams.set("voltar", req.nextUrl.pathname);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = { matcher: ["/cliente/:path*", "/admin/:path*"] };
