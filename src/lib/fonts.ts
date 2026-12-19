import { Fraunces, Poppins } from "next/font/google";

/**
 * Fontes da home oficial ("Opção C"). Centralizadas aqui pra toda página que usar
 * o mesmo visual (home, marketplace, planos de social media etc.) importar daqui
 * em vez de chamar `next/font/google` de novo em cada arquivo.
 */
export const fraunces = Fraunces({
  variable: "--oc-serif",
  subsets: ["latin"],
  weight: "600",
  style: ["normal", "italic"],
});

export const poppins = Poppins({
  variable: "--oc-sans",
  subsets: ["latin"],
  weight: ["400", "500"],
});

/** Fontes da home "Vitrine": Poppins em quatro pesos e Fraunces itálica para as palavras de destaque. */
export const vitrineSerif = Fraunces({
  variable: "--vt-serif",
  subsets: ["latin"],
  weight: "500",
  style: ["italic"],
});

export const vitrineSans = Poppins({
  variable: "--vt-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});
