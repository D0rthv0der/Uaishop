import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Permite que o Turbopack atualize a tela automaticamente via Tailscale
  allowedDevOrigins: ["100.82.39.76"],
  serverExternalPackages: ["@xenova/transformers", "onnxruntime-node"],
  experimental: {
    proxyClientMaxBodySize: "64mb",
    serverActions: {
      bodySizeLimit: "64mb",
    },
  },
};

export default nextConfig;
