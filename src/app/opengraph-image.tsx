import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

/**
 * Imagem que aparece quando alguém compartilha um link do site
 * (WhatsApp, Instagram, LinkedIn...). Vale pra todas as páginas que
 * não definem uma imagem própria.
 */
export const alt = "Ace — O ás do seu negócio";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const STAR = "M50 0C54 28 72 46 100 50C72 54 54 72 50 100C46 72 28 54 0 50C28 46 46 28 50 0Z";

export default async function Image() {
  const logo = await readFile(join(process.cwd(), "public/images/opcao-c/logo-ace-branco.png"));
  const logoSrc = `data:image/png;base64,${logo.toString("base64")}`;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px 80px",
          background: "#32045B",
          color: "#fff",
          position: "relative",
        }}
      >
        <svg
          viewBox="0 0 100 100"
          width={520}
          height={520}
          style={{ position: "absolute", right: -90, top: 55, opacity: 0.18 }}
        >
          <path d={STAR} fill="#CEB0E8" />
        </svg>
        <svg viewBox="0 0 100 100" width={64} height={64} style={{ position: "absolute", right: 300, top: 120 }}>
          <path d={STAR} fill="#F66F8A" />
        </svg>

        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={logoSrc} width={194} height={96} alt="" />

        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <div style={{ display: "flex", fontSize: 96, fontWeight: 700, lineHeight: 1.02, letterSpacing: -2 }}>
            O ás do seu negócio.
          </div>
          <div style={{ display: "flex", fontSize: 34, color: "#CEB0E8", maxWidth: 860, lineHeight: 1.35 }}>
            Design, conteúdo, tráfego, foto, site e sistema — num lugar só.
          </div>
        </div>
      </div>
    ),
    size,
  );
}
