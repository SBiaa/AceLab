import type { Metadata } from "next";
import { Playfair_Display, DM_Sans } from "next/font/google";
import { CustomCursor } from "@/components/ui/CustomCursor";
import "./globals.css";

// Playfair + DM Sans só são usadas no funil (/comecar), nos briefings e em componentes antigos de ui/.
// A home e a área logada usam Fraunces + Poppins. Sem preload, o navegador só baixa estas
// fontes nas páginas em que algum texto de fato as usa.
const playfairDisplay = Playfair_Display({
  variable: "--font-display",
  preload: false,
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800", "900"],
  style: ["normal", "italic"],
});

const dmSans = DM_Sans({
  variable: "--font-body",
  preload: false,
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
});

/** Endereço público do site, usado pra montar os links absolutos das imagens de compartilhamento. */
const siteUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "Ace Lab — Design, marketing e tecnologia pra sua marca crescer",
  description:
    "Laboratório criativo que transforma pequenos negócios em marcas de verdade. Design, marketing e tecnologia em um lugar só.",
  openGraph: {
    type: "website",
    locale: "pt_BR",
    siteName: "Ace",
  },
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR" className={`${playfairDisplay.variable} ${dmSans.variable}`}>
      <body>
        {children}
        <CustomCursor />
      </body>
    </html>
  );
}
