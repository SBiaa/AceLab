import QRCode from "qrcode";
import { getOrm } from "@/db";
import { podeUsar } from "@/server/acesso";
import { AcessoNegadoError } from "@/server/dal";
import { getKit } from "@/server/dal-leads";
import { getActor } from "@/server/session";

const UUID = /^[0-9a-f-]{36}$/i;

/** PNG do QR code. Só o dono do kit (ou admin) baixa. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const actor = await getActor();
  if (!actor) return new Response("Não autorizado", { status: 401 });
  if (!(await podeUsar(getOrm(), actor, "kit_google"))) return new Response("Ferramenta indisponível", { status: 403 });
  const { id } = await params;
  if (!UUID.test(id)) return new Response("Não encontrado", { status: 404 });
  try {
    const kit = await getKit(getOrm(), actor, id);
    if (!kit) return new Response("Não encontrado", { status: 404 });
    const png = await QRCode.toBuffer(kit.googleUrl, { type: "png", margin: 2, width: 800, color: { dark: "#32045b", light: "#ffffff" } });
    return new Response(new Uint8Array(png), {
      headers: { "Content-Type": "image/png", "Cache-Control": "private, no-store" },
    });
  } catch (e) {
    if (e instanceof AcessoNegadoError) return new Response("Não encontrado", { status: 404 });
    throw e;
  }
}
