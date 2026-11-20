/**
 * Coleta agendada do Instagram (Vercel Cron, ver vercel.json). Protegida por CRON_SECRET:
 * a Vercel envia "Authorization: Bearer <CRON_SECRET>" nas execuções agendadas. Sem o segredo configurado, recusa tudo.
 */
import { timingSafeEqual } from "node:crypto";
import { getOrm } from "@/db";
import { sincronizarTodas } from "@/server/dal-meta";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

function autorizado(req: Request): boolean {
  const segredo = process.env.CRON_SECRET;
  if (!segredo) return false;
  const recebido = req.headers.get("authorization") ?? "";
  const esperado = `Bearer ${segredo}`;
  const a = Buffer.from(recebido);
  const b = Buffer.from(esperado);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function GET(req: Request) {
  if (!autorizado(req)) return new Response("Não autorizado", { status: 401 });
  const resultado = await sincronizarTodas(getOrm());
  // Só contagens: nada de token nem dado de cliente na resposta.
  return Response.json({
    empresas: resultado.length,
    ok: resultado.filter((r) => r.ok).length,
    comErro: resultado.filter((r) => !r.ok).length,
  });
}
