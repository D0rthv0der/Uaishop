import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { cookieSecure } from "@/lib/auth";

const COOKIE = "password_reset";
const key = new TextEncoder().encode(process.env.JWT_SECRET || "uaishop-secret-key-12345");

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
    const { payload } = await jwtVerify(value, key, { algorithms: ["HS256"] });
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
    .sign(key);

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
