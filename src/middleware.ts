import { NextRequest, NextResponse } from "next/server";

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const ticket = request.cookies.get("password_reset")?.value;

  if (pathname.startsWith("/auth/esqueci-senha/codigo") && !ticket) {
    return NextResponse.redirect(new URL("/auth/esqueci-senha", request.url));
  }

  if (pathname.startsWith("/auth/esqueci-senha/nova-senha") && !ticket) {
    return NextResponse.redirect(new URL("/auth/esqueci-senha", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/auth/esqueci-senha/codigo", "/auth/esqueci-senha/nova-senha"],
};
