import { createHmac } from "crypto";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { cookieSecure } from "@/lib/auth";
import { jwtSecretKey, TOKEN_AUDIENCE, TOKEN_ISSUER } from "@/lib/appSecret";

const COOKIE = "password_reset";

function signingKey() {
  return new TextEncoder().encode(jwtSecretKey());
}

const tokenChecks = {
  algorithms: ["HS256"],
  issuer: TOKEN_ISSUER,
  audience: TOKEN_AUDIENCE,
};

export function hashResetCode(userId: string, code: string) {
  const pepper = process.env.PASSWORD_PEPPER;
  if (!pepper) throw new Error("PASSWORD_PEPPER ausente.");
  return createHmac("sha256", pepper).update(`${userId}:${code}`).digest("hex");
}

export function resendCooldownSeconds(sentAt: number | undefined, now = Date.now()) {
  if (!sentAt) return 60;
  return Math.max(0, 60 - Math.floor((now - sentAt) / 1000));
}

export type ResetFlow = {
  purpose: "password_reset";
  step: "codigo" | "senha";
  email: string;
  tokenId?: string;
  sentAt?: number;
  origem?: "perfil";
};

export async function getResetFlow(): Promise<ResetFlow | null> {
  const value = (await cookies()).get(COOKIE)?.value;
  if (!value) return null;
  try {
    const { payload } = await jwtVerify(value, signingKey(), tokenChecks);
    if (payload.purpose !== "password_reset") return null;
    if (payload.step !== "codigo" && payload.step !== "senha") return null;
    if (typeof payload.email !== "string" || !payload.email) return null;
    return {
      purpose: "password_reset",
      step: payload.step,
      email: payload.email,
      tokenId: typeof payload.tokenId === "string" ? payload.tokenId : undefined,
      sentAt: typeof payload.sentAt === "number" ? payload.sentAt : undefined,
      origem: payload.origem === "perfil" ? "perfil" : undefined,
    };
  } catch {
    return null;
  }
}

export async function setResetFlow(flow: Omit<ResetFlow, "purpose">) {
  const token = await new SignJWT({ purpose: "password_reset", ...flow })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("15m")
    .setIssuer(TOKEN_ISSUER)
    .setAudience(TOKEN_AUDIENCE)
    .sign(signingKey());

  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    secure: await cookieSecure(),
    sameSite: "lax",
    path: "/",
    maxAge: 15 * 60,
  });
}

export async function clearResetFlow() {
  (await cookies()).delete(COOKIE);
}
