import { NextRequest, NextResponse } from "next/server";
import { clientIpFromHeaders } from "@/lib/loginThrottle";
import { hitLimit } from "@/lib/requestGuard";
import { securityHeaderList } from "@/lib/securityHeaders";
import {
  canViewSite,
  DEV_ACCESS_COOKIE,
  hasDevAccess,
} from "@/lib/siteAccess";

function applySecurityHeaders(response: NextResponse, nonce?: string) {
  for (const header of securityHeaderList(nonce)) {
    response.headers.set(header.key, header.value);
  }
  return response;
}

function pageNonce() {
  if (process.env.NODE_ENV !== "production") return undefined;
  return crypto.randomUUID();
}

function httpsRedirect(request: NextRequest) {
  if (process.env.NODE_ENV !== "production") return null;
  const forwarded = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim().toLowerCase();
  if (forwarded !== "http") return null;
  const url = request.nextUrl.clone();
  url.protocol = "https:";
  return applySecurityHeaders(NextResponse.redirect(url, 308));
}

function tooMany(retryAfterSec: number) {
  return applySecurityHeaders(
    new NextResponse("Muitas requisições. Aguarde um instante e tente de novo.", {
      status: 429,
      headers: {
        "content-type": "text/plain; charset=utf-8",
        "cache-control": "no-store",
        "retry-after": String(retryAfterSec),
      },
    })
  );
}

function maintenancePage() {
  return new NextResponse(
    `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="robots" content="noindex, nofollow">
  <title>UaiShop — em desenvolvimento</title>
  <style>
    body { margin:0; min-height:100vh; display:flex; align-items:center; justify-content:center;
      background:#fafaf9; color:#1c1917; font-family:Arial,Helvetica,sans-serif; padding:24px; }
    main { max-width:440px; text-align:center; }
    .mark { width:56px; height:56px; margin:0 auto 16px; border-radius:14px; background:#15803d;
      display:flex; align-items:center; justify-content:center; color:#fff; font-weight:800; font-size:22px; }
    h1 { margin:0 0 10px; font-size:26px; }
    p { margin:0; color:#57534e; line-height:1.6; font-size:16px; }
  </style>
</head>
<body>
  <main>
    <div class="mark" aria-hidden="true">U</div>
    <h1>Em desenvolvimento</h1>
    <p>O UaiShop ainda não está aberto ao público. Em breve você poderá comprar e vender tratores por aqui.</p>
  </main>
</body>
</html>`,
    {
      status: 503,
      headers: {
        "content-type": "text/html; charset=utf-8",
        "cache-control": "no-store",
        "retry-after": "86400",
        "x-robots-tag": "noindex, nofollow",
      },
    }
  );
}

function continueWithPath(request: NextRequest) {
  const nonce = pageNonce();
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-pathname", request.nextUrl.pathname);
  const csp = securityHeaderList(nonce).find((header) => header.key === "Content-Security-Policy");
  if (csp) requestHeaders.set("content-security-policy", csp.value);
  return applySecurityHeaders(
    NextResponse.next({
      request: { headers: requestHeaders },
    }),
    nonce
  );
}

export async function proxy(request: NextRequest) {
  const secureRedirect = httpsRedirect(request);
  if (secureRedirect) return secureRedirect;

  const { pathname } = request.nextUrl;
  const ip = clientIpFromHeaders(request.headers);
  const siteLimit = await hitLimit(`site:${ip}`, 180, 60_000);
  if (siteLimit.limited) return tooMany(siteLimit.retryAfterSec);
  const authPost =
    request.method === "POST" &&
    (pathname.startsWith("/auth/login") ||
      pathname.startsWith("/auth/register") ||
      pathname.startsWith("/auth/esqueci-senha"));
  if (authPost) {
    const authLimit = await hitLimit(`auth:${ip}`, 20, 60_000);
    if (authLimit.limited) return tooMany(authLimit.retryAfterSec);
  }

  const ticket = request.cookies.get("password_reset")?.value;

  if (pathname.startsWith("/auth/esqueci-senha/codigo") && !ticket) {
    return applySecurityHeaders(NextResponse.redirect(new URL("/auth/esqueci-senha", request.url)));
  }

  if (pathname.startsWith("/auth/esqueci-senha/nova-senha") && !ticket) {
    return applySecurityHeaders(NextResponse.redirect(new URL("/auth/esqueci-senha", request.url)));
  }

  if (!canViewSite(request)) {
    return applySecurityHeaders(maintenancePage());
  }

  const key = process.env.DEV_ACCESS_KEY;
  if (
    key &&
    hasDevAccess(request) &&
    request.nextUrl.searchParams.get("acesso") === key
  ) {
    const clean = request.nextUrl.clone();
    clean.searchParams.delete("acesso");
    const response = NextResponse.redirect(clean);
    response.cookies.set(DEV_ACCESS_COOKIE, key, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
      secure: request.nextUrl.protocol === "https:",
    });
    return applySecurityHeaders(response);
  }

  return continueWithPath(request);
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|icon\\.svg|apple-touch-icon\\.png|images/|uploads/).*)",
  ],
};
