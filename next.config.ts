import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Permite que o Turbopack atualize a tela automaticamente via Tailscale
  allowedDevOrigins: ["100.82.39.76"],
} as any;

export default nextConfig;
