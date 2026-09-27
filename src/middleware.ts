import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";
import { ADMIN_HOME, isAdminPage } from "@/lib/adminGate";
import {
  canViewSite,
  DEV_ACCESS_COOKIE,
  hasDevAccess,
} from "@/lib/siteAccess";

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

async function requestIsAdmin(request: NextRequest) {
  const token = request.cookies.get("session")?.value;
  if (!token) return false;
  try {
    const secret = process.env.JWT_SECRET || "uaishop-secret-key-12345";
    const { payload } = await jwtVerify(token, new TextEncoder().encode(secret), {
      algorithms: ["HS256"],
    });
    return payload.isAdmin === true;
  } catch {
    return false;
  }
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const ticket = request.cookies.get("password_reset")?.value;

  if (pathname.startsWith("/auth/esqueci-senha/codigo") && !ticket) {
    return NextResponse.redirect(new URL("/auth/esqueci-senha", request.url));
  }

  if (pathname.startsWith("/auth/esqueci-senha/nova-senha") && !ticket) {
    return NextResponse.redirect(new URL("/auth/esqueci-senha", request.url));
  }

  if (!canViewSite(request)) {
    return maintenancePage();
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
    return response;
  }

  if ((await requestIsAdmin(request)) && !isAdminPage(pathname)) {
    return NextResponse.redirect(new URL(ADMIN_HOME, request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|icon\\.svg|apple-touch-icon\\.png|images/|uploads/).*)",
  ],
};
