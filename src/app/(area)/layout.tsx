import type { Metadata } from "next";
import { Fraunces, Poppins } from "next/font/google";
import "./area.css";

const fraunces = Fraunces({ variable: "--font-fraunces", subsets: ["latin"], weight: ["500", "600", "700"] });
const poppins = Poppins({ variable: "--font-poppins", subsets: ["latin"], weight: ["400", "500", "600"] });

export const metadata: Metadata = {
  title: "Área do cliente — Ace",
  robots: { index: false, follow: false },
};

export default function AreaLayout({ children }: { children: React.ReactNode }) {
  return <div className={`area ${fraunces.variable} ${poppins.variable}`}>{children}</div>;
}
