"use client";

import Script from "next/script";
import { useEffect } from "react";

const ADS_ID = process.env.NEXT_PUBLIC_GOOGLE_ADS_ID; // ex.: AW-123456789
const LABEL = process.env.NEXT_PUBLIC_GOOGLE_ADS_WHATSAPP_LABEL; // rótulo da conversão

type Gtag = (...args: unknown[]) => void;

// Instala a tag do Google Ads e conta cada clique em link do WhatsApp como conversão.
export function AdsTracking() {
  useEffect(() => {
    if (!ADS_ID || !LABEL) return;
    const onClick = (e: MouseEvent) => {
      const link = (e.target as HTMLElement).closest?.('a[href*="wa.me"]');
      if (!link) return;
      const gtag = (window as unknown as { gtag?: Gtag }).gtag;
      gtag?.("event", "conversion", { send_to: `${ADS_ID}/${LABEL}` });
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  if (!ADS_ID) return null;

  return (
    <>
      <Script src={`https://www.googletagmanager.com/gtag/js?id=${ADS_ID}`} strategy="afterInteractive" />
      <Script id="google-ads" strategy="afterInteractive">
        {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}window.gtag=gtag;gtag('js',new Date());gtag('config','${ADS_ID}');`}
      </Script>
    </>
  );
}
