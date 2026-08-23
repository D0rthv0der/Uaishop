import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Permite que o Turbopack atualize a tela automaticamente via Tailscale
  allowedDevOrigins: ["100.82.39.76"],
  serverExternalPackages: ["@xenova/transformers", "onnxruntime-node"],
  experimental: {
    serverActions: {
      bodySizeLimit: "15mb",
    },
  },
};

export default nextConfig;
