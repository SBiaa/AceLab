import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    // Upload de print/mídia de post pelo painel admin (limite da Vercel: 4,5 MB por requisição).
    serverActions: { bodySizeLimit: "4mb" },
  },
};

export default nextConfig;
