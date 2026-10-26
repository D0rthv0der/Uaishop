import { NextRequest, NextResponse } from "next/server";
import { decrypt } from "@/lib/auth";
import { registrationHeader, requestIsHttps } from "@/lib/deviceSession";
import { clientIpFromHeaders } from "@/lib/loginThrottle";
import { hitLimit } from "@/lib/requestGuard";
import { securityHeaderList } from "@/lib/securityHeaders";
import {
  canViewSite,
  DEV_ACCESS_COOKIE,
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

function maintenancePage(showGate: boolean, rejected = false) {
  const gate = showGate
    ? `<form method="post" action="/acesso-equipe">
    <label for="chave">Acesso da equipe</label>
    <input id="chave" name="chave" type="password" autocomplete="current-password" required>
    <button type="submit">Entrar</button>
  </form>`
    : "";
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
    .warn { margin-top:16px; color:#9a3412; font-weight:700; }
    form { margin-top:28px; display:flex; flex-direction:column; gap:10px; text-align:left; }
    label { font-size:14px; font-weight:700; color:#44403c; }
    input { width:100%; box-sizing:border-box; padding:12px 14px; border:1px solid #d6d3d1; border-radius:8px; font-size:16px; }
    button { border:0; border-radius:8px; padding:12px 16px; background:#166534; color:#fff; font-weight:700; font-size:16px; }
  </style>
</head>
<body>
  <main>
    <div class="mark" aria-hidden="true">U</div>
    <h1>Em desenvolvimento</h1>
    <p>O UaiShop ainda não está aberto ao público. Em breve você poderá comprar e vender tratores por aqui.</p>
    ${rejected ? `<p class="warn">A chave não confere.</p>` : ""}
    ${gate}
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

async function continueWithPath(request: NextRequest) {
  const nonce = pageNonce();
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-pathname", request.nextUrl.pathname);
  const csp = securityHeaderList(nonce).find((header) => header.key === "Content-Security-Policy");
  if (csp) requestHeaders.set("content-security-policy", csp.value);
  const response = applySecurityHeaders(
    NextResponse.next({
      request: { headers: requestHeaders },
    }),
    nonce
  );
  return offerDeviceBinding(request, response);
}

async function offerDeviceBinding(request: NextRequest, response: NextResponse) {
  const { pathname } = request.nextUrl;
  if (pathname === "/sessao/registrar" || pathname === "/sessao/renovar") return response;
  if (!requestIsHttps(request)) return response;
  const token = request.cookies.get("session")?.value;
  if (!token) return response;
  try {
    const payload = await decrypt(token);
    if (!payload.userId || typeof payload.ds === "string") return response;
    const exp = typeof payload.exp === "number" ? payload.exp : 0;
    if (exp * 1000 - Date.now() < 60_000) return response;
    response.headers.set("Secure-Session-Registration", registrationHeader(token));
  } catch {
    // Sessão ilegível não inicia o vínculo.
  }
  return response;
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

  const key = process.env.DEV_ACCESS_KEY;
  if (request.method === "POST" && pathname === "/acesso-equipe") {
    let typed = "";
    try {
      const form = await request.formData();
      const value = form.get("chave");
      typed = typeof value === "string" ? value : "";
    } catch {
      typed = "";
    }
    if (key && typed === key) {
      const response = NextResponse.redirect(new URL("/", request.url), 303);
      const forwarded = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim().toLowerCase();
      response.cookies.set(DEV_ACCESS_COOKIE, key, {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 24 * 30,
        secure: forwarded === "https" || request.nextUrl.protocol === "https:",
      });
      return applySecurityHeaders(response);
    }
    return applySecurityHeaders(maintenancePage(Boolean(key), true));
  }

  if (!canViewSite(request)) {
    return applySecurityHeaders(maintenancePage(Boolean(key)));
  }

  return continueWithPath(request);
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|icon\\.svg|apple-touch-icon\\.png|images/|uploads/).*)",
  ],
};
