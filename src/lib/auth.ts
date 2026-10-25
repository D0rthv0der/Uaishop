import { jwtVerify, SignJWT, type JWTPayload } from "jose";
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
};

const tokenChecks = {
  algorithms: ["HS256"],
  issuer: TOKEN_ISSUER,
  audience: TOKEN_AUDIENCE,
};

export const SESSION_MAX_AGE_SECONDS = 8 * 60 * 60;

export async function encrypt(payload: SessionPayload) {
  const sv = typeof payload.sv === "number" ? payload.sv : 0;
  return await new SignJWT({ ...payload, sv })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE_SECONDS}s`)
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

export async function setSessionCookie(token: string) {
  const cookieStore = await cookies();
  cookieStore.set("session", token, {
    httpOnly: true,
    secure: await cookieSecure(),
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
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
  try {
    const { prisma } = await import("@/lib/prisma");
    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      select: { is_active: true, is_admin: true, session_version: true },
    });
    if (!user?.is_active) return null;
    const sv = typeof payload.sv === "number" ? payload.sv : 0;
    if (user.session_version !== sv) return null;
    return { ...payload, isAdmin: user.is_admin, sv: user.session_version };
  } catch {
    return null;
  }
}

export async function revokeOtherSessions(userId: string) {
  const { prisma } = await import("@/lib/prisma");
  await prisma.user.update({
    where: { id: userId },
    data: { session_version: { increment: 1 } },
  });
}
