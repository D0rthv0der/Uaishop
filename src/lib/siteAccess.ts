import type { NextRequest } from "next/server";

export const DEV_ACCESS_COOKIE = "uaishop_dev";

function hostnameOf(request: NextRequest) {
  const host = request.headers.get("host") || request.nextUrl.hostname || "";
  return host.split(":")[0]?.toLowerCase() ?? "";
}

function ipv4Parts(value: string) {
  const parts = value.split(".");
  if (parts.length !== 4) return null;
  const nums = parts.map((part) => Number(part));
  if (nums.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return null;
  return nums;
}

/** Loopback, LAN e faixa Tailscale (100.64.0.0/10). */
export function isPrivateOrDevHost(host: string) {
  if (
    host === "localhost" ||
    host === "127.0.0.1" ||
    host === "[::1]" ||
    host === "::1" ||
    host.endsWith(".local") ||
    host.endsWith(".ts.net")
  ) {
    return true;
  }

  const ip = host.startsWith("::ffff:") ? host.slice(7) : host;
  const parts = ipv4Parts(ip);
  if (!parts) return false;

  const [a, b] = parts;
  if (a === 10 || a === 127) return true;
  if (a === 192 && b === 168) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 100 && b >= 64 && b <= 127) return true;
  return false;
}

export function hasDevAccess(request: NextRequest) {
  const key = process.env.DEV_ACCESS_KEY;
  if (!key) return false;
  if (request.cookies.get(DEV_ACCESS_COOKIE)?.value === key) return true;
  return request.nextUrl.searchParams.get("acesso") === key;
}

/** Aberto no `next dev` e em host local/Tailscale. Fechado no domínio público. */
export function canViewSite(request: NextRequest) {
  if (process.env.NODE_ENV !== "production") return true;
  if (process.env.SITE_ACCESS === "public") return true;
  if (isPrivateOrDevHost(hostnameOf(request))) return true;
  return hasDevAccess(request);
}
