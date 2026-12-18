import Link from "next/link";
import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { getOrm } from "@/db";
import { PrintButton } from "@/components/area/PrintButton";
import { Star } from "@/components/ui/Star";
import { AcessoNegadoError } from "@/server/dal";
import { getKit } from "@/server/dal-leads";
import { requireFerramenta } from "@/server/session";

const UUID = /^[0-9a-f-]{36}$/i;

/** Cartaz A5/A4 imprimível (use "Imprimir / salvar em PDF"). O QR é gerado no servidor e inline em SVG. */
export default async function KitResultado({ params }: { params: Promise<{ id: string }> }) {
  const actor = await requireFerramenta("kit_google");
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  let kit;
  try {
    kit = await getKit(getOrm(), actor, id);
  } catch (e) {
    if (e instanceof AcessoNegadoError) notFound();
    throw e;
  }
  if (!kit) notFound();
  const svg = await QRCode.toString(kit.googleUrl, { type: "svg", margin: 1, width: 320, color: { dark: "#32045b", light: "#ffffff" } });

  return (
    <>
      <div className="a-stack no-print">
        <Link href="/lead">← Voltar</Link>
        <h1>Seu kit está pronto ✦</h1>
        <p className="a-muted">Imprima o cartaz e coloque no balcão, na mesa ou no caixa. Quando o cliente elogiar, é só apontar para o QR code.</p>
        <div className="a-row" style={{ justifyContent: "flex-start", gap: 8 }}>
          <PrintButton />
          <a className="a-btn sm" href={`/lead/kit/${kit.id}/qr`} download={`qr-avaliacoes-${kit.id.slice(0, 8)}.png`}>
            Baixar só o QR code (PNG)
          </a>
        </div>
      </div>

      <article
        aria-label="Cartaz de avaliações"
        style={{
          background: "#fff",
          border: "2px solid var(--a-plum)",
          borderRadius: 24,
          padding: "40px 24px",
          maxWidth: 520,
          margin: "0 auto",
          textAlign: "center",
          display: "grid",
          gap: 18,
          justifyItems: "center",
        }}
      >
        <p style={{ color: "var(--a-crimson)", fontSize: "2rem", margin: 0 }} aria-hidden="true">
          ★ ★ ★ ★ ★
        </p>
        <h2 style={{ fontSize: "2rem" }}>Gostou? Avalie a gente no Google!</h2>
        <p style={{ fontSize: "1.1rem" }}>Aponte a câmera do celular para o QR code. Leva menos de 1 minuto.</p>
        <div style={{ width: 280, height: 280 }} dangerouslySetInnerHTML={{ __html: svg }} />
        <strong style={{ fontSize: "1.3rem" }}>{kit.nomeNegocio}</strong>
        <p className="a-hint" style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <Star size={14} color="plum" /> Kit gratuito by Ace
        </p>
      </article>
    </>
  );
}
