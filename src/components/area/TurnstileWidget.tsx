"use client";

import Script from "next/script";

/** Caixa anti-robô da Cloudflare. Sem NEXT_PUBLIC_TURNSTILE_SITE_KEY não aparece (só em desenvolvimento passa sem). */
export function TurnstileWidget() {
  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
  if (!siteKey) return null;
  return (
    <>
      <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js" strategy="lazyOnload" />
      <div className="cf-turnstile" data-sitekey={siteKey} data-language="pt-br" />
    </>
  );
}

/** Campo-isca: invisível para pessoas, robôs costumam preencher. */
export function CampoIsca() {
  return (
    <div aria-hidden="true" style={{ position: "absolute", left: "-10000px", height: 0, overflow: "hidden" }}>
      <label>
        Não preencha este campo
        <input type="text" name="website" tabIndex={-1} autoComplete="off" />
      </label>
    </div>
  );
}
