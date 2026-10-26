import { createHmac } from "crypto";
import { jwtVerify, SignJWT, type JWTPayload } from "jose";
import type { PrismaClient } from "@prisma/client";
import { cookies, headers } from "next/headers";
import { jwtSecretKey, TOKEN_AUDIENCE, TOKEN_ISSUER } from "@/lib/appSecret";

function signingKey() {
  return new TextEncoder().encode(jwtSecretKey());
}

export type SessionPayload = JWTPayload & {
  userId: string;
  email?: string;
  nome?: string;
  isAdmin?: boolean;
  foto_perfil?: string | null;
  sv?: number;
  bh?: string;
  ds?: string;
};

const tokenChecks = {
  algorithms: ["HS256"],
  issuer: TOKEN_ISSUER,
  audience: TOKEN_AUDIENCE,
};

export const SESSION_MAX_AGE_SECONDS = 8 * 60 * 60;

async function browserStamp() {
  const ua = (await headers()).get("user-agent") ?? "";
  return createHmac("sha256", jwtSecretKey()).update(ua).digest("base64url").slice(0, 32);
}

export function sessionCookieOptions(secure: boolean, maxAge = SESSION_MAX_AGE_SECONDS) {
  return {
    httpOnly: true,
    secure,
    sameSite: "lax" as const,
    path: "/",
    maxAge,
  };
}

export async function encrypt(payload: SessionPayload, lifetimeSeconds = SESSION_MAX_AGE_SECONDS) {
  const sv = typeof payload.sv === "number" ? payload.sv : 0;
  const bh = await browserStamp();
  const claims: SessionPayload = { ...payload, sv, bh };
  if (typeof payload.ds !== "string" || !payload.ds) delete claims.ds;
  const lifetime = Math.max(1, Math.floor(lifetimeSeconds));
  return await new SignJWT(claims)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${lifetime}s`)
    .setIssuer(TOKEN_ISSUER)
    .setAudience(TOKEN_AUDIENCE)
    .sign(signingKey());
}

export async function decrypt(input: string): Promise<SessionPayload> {
  const { payload } = await jwtVerify(input, signingKey(), tokenChecks);
  return payload as SessionPayload;
}

export async function cookieSecure() {
  const forwarded = (await headers()).get("x-forwarded-proto");
  const proto = forwarded?.split(",")[0]?.trim().toLowerCase();
  return proto === "https";
}

export async function setSessionCookie(token: string, maxAge = SESSION_MAX_AGE_SECONDS) {
  const cookieStore = await cookies();
  cookieStore.set("session", token, sessionCookieOptions(await cookieSecure(), maxAge));
}

export async function readSessionCookie(): Promise<SessionPayload | null> {
  const session = (await cookies()).get("session")?.value;
  if (!session) return null;
  try {
    return await decrypt(session);
  } catch {
    return null;
  }
}

export async function getSession() {
  const payload = await readSessionCookie();
  if (!payload?.userId) return null;
  const bh = typeof payload.bh === "string" ? payload.bh : "";
  if (!bh || bh !== (await browserStamp())) return null;
  try {
    const { prisma } = await import("@/lib/prisma");
    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      select: { is_active: true, is_admin: true, session_version: true },
    });
    if (!user?.is_active) return null;
    const sv = typeof payload.sv === "number" ? payload.sv : 0;
    if (user.session_version !== sv) return null;
    const bound = await boundDeviceId(prisma, payload.userId, sv);
    const ds = typeof payload.ds === "string" ? payload.ds : "";
    if (bound === undefined) {
      if (ds) return null;
    } else if (bound && ds !== bound) {
      return null;
    }
    return { ...payload, isAdmin: user.is_admin, sv: user.session_version };
  } catch {
    return null;
  }
}

async function boundDeviceId(prisma: PrismaClient, userId: string, sv: number) {
  try {
    const device = await prisma.deviceSession.findFirst({
      where: { user_id: userId, session_version: sv, expira_em: { gt: new Date() } },
      select: { id: true },
    });
    return device?.id ?? "";
  } catch {
    return undefined;
  }
}

export async function revokeOtherSessions(userId: string) {
  const { prisma } = await import("@/lib/prisma");
  await prisma.user.update({
    where: { id: userId },
    data: { session_version: { increment: 1 } },
  });
  await prisma.deviceSession.deleteMany({ where: { user_id: userId } }).catch(() => undefined);
}
