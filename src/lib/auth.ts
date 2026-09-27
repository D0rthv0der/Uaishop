import { jwtVerify, SignJWT, type JWTPayload } from "jose";
import { cookies, headers } from "next/headers";

const secretKey = process.env.JWT_SECRET || "uaishop-secret-key-12345";
const key = new TextEncoder().encode(secretKey);

export type SessionPayload = JWTPayload & {
  userId: string;
  email?: string;
  nome?: string;
  isAdmin?: boolean;
  foto_perfil?: string | null;
};

export async function encrypt(payload: SessionPayload) {
  return await new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("24h")
    .sign(key);
}

export async function decrypt(input: string): Promise<SessionPayload> {
  const { payload } = await jwtVerify(input, key, {
    algorithms: ["HS256"],
  });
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
    maxAge: 60 * 60 * 24,
  });
}

export async function getSession() {
  const cookieStore = await cookies();
  const session = cookieStore.get("session")?.value;
  if (!session) return null;
  try {
    return await decrypt(session);
  } catch {
    return null;
  }
}
