import { createHmac, randomBytes, timingSafeEqual } from "crypto";
import { decodeProtectedHeader, importJWK, jwtVerify } from "jose";
import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { jwtSecretKey } from "@/lib/appSecret";
import {
  encrypt,
  getSession,
  SESSION_MAX_AGE_SECONDS,
  sessionCookieOptions,
} from "@/lib/auth";
import { clientIpFromHeaders } from "@/lib/loginThrottle";
import { prisma } from "@/lib/prisma";
import { hitLimit } from "@/lib/requestGuard";

const CHALLENGE_MS = 5 * 60 * 1000;
const COOKIE_NAME = "session";

type PublicJwk = { kty: "EC"; crv: "P-256"; x: string; y: string };

export function registrationHeader(sessionToken: string) {
  return `(ES256);path="/sessao/registrar";challenge="${registrationChallenge(sessionToken)}"`;
}

export async function registerDeviceSession(request: Request) {
  const limited = await tooMany(request);
  if (limited) return limited;

  const token = await currentSessionToken();
  const session = await getSession();
  if (!token || !session?.userId || typeof session.exp !== "number") {
    return empty(401);
  }
  const proof = await proofFrom(request);
  const registered = await verifyRegistration(proof, token);
  if (!registered) return empty(401);

  const expiraEm = new Date(session.exp * 1000);
  if (expiraEm.getTime() - Date.now() < 60_000) {
    return stopped();
  }

  const id = randomBytes(16).toString("base64url");
  const challenge = randomBytes(32).toString("base64url");
  const sv = typeof session.sv === "number" ? session.sv : 0;
  try {
    await prisma.deviceSession.deleteMany({
      where: { user_id: session.userId, session_version: sv, expira_em: { lt: new Date() } },
    });
    const existing = await prisma.deviceSession.findFirst({
      where: { user_id: session.userId, session_version: sv, expira_em: { gt: new Date() } },
      select: { id: true },
    });
    if (existing) return stopped();
    await prisma.deviceSession.create({
      data: {
        id,
        user_id: session.userId,
        session_version: sv,
        public_jwk: JSON.stringify(registered),
        challenge,
        challenge_expira: new Date(Date.now() + CHALLENGE_MS),
        expira_em: expiraEm,
      },
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return stopped();
    }
    console.error("[uaishop] vínculo de sessão");
    return empty(503);
  }

  return sessionResponse(request, session, id, expiraEm, challenge);
}

export async function refreshDeviceSession(request: Request) {
  const limited = await tooMany(request);
  if (limited) return limited;

  const id = request.headers.get("sec-secure-session-id")?.trim() || "";
  if (!id || id.length > 80) return empty(401);
  const row = await prisma.deviceSession.findUnique({ where: { id } }).catch(() => null);
  if (!row || row.expira_em.getTime() <= Date.now()) return empty(401);

  const user = await prisma.user.findUnique({
    where: { id: row.user_id },
    select: { is_active: true, session_version: true, email: true, nome: true, sobrenome: true, is_admin: true },
  });
  if (!user?.is_active || user.session_version !== row.session_version) return empty(401);

  const proof = await proofFrom(request);
  const jwk = parseStoredJwk(row.public_jwk);
  const fresh =
    jwk &&
    proof &&
    row.challenge &&
    row.challenge_expira &&
    row.challenge_expira.getTime() > Date.now() &&
    (await verifyRefresh(proof, jwk, row.challenge));
  if (!fresh) {
    const challenge = randomBytes(32).toString("base64url");
    await prisma.deviceSession.update({
      where: { id },
      data: { challenge, challenge_expira: new Date(Date.now() + CHALLENGE_MS) },
    });
    return new NextResponse(null, {
      status: 403,
      headers: {
        "cache-control": "no-store",
        "Secure-Session-Challenge": `"${challenge}";id="${id}"`,
      },
    });
  }

  const { displayPersonName } = await import("@/lib/validations");
  return sessionResponse(
    request,
    {
      userId: row.user_id,
      email: user.email,
      nome: displayPersonName(user),
      isAdmin: user.is_admin,
      sv: user.session_version,
      exp: Math.floor(row.expira_em.getTime() / 1000),
    },
    id,
    row.expira_em
  );
}

async function sessionResponse(
  request: Request,
  session: { userId: string; email?: string; nome?: string; isAdmin?: boolean; sv?: number; exp?: number },
  id: string,
  expiraEm: Date,
  challenge?: string
) {
  // Mantém a validade original da sessão (até 8h). Antes o cookie caía para 10 min
  // e, se o navegador não renovasse o Secure Session, o usuário “logado” perdia a conta.
  const remaining = Math.floor((expiraEm.getTime() - Date.now()) / 1000);
  const lifetime = Math.max(60, Math.min(SESSION_MAX_AGE_SECONDS, remaining));
  const secure = requestIsHttps(request);
  const token = await encrypt(
    {
      userId: session.userId,
      email: session.email,
      nome: session.nome,
      isAdmin: session.isAdmin,
      sv: session.sv,
      ds: id,
    },
    lifetime
  );
  const response = NextResponse.json({
    session_identifier: id,
    refresh_url: "/sessao/renovar",
    scope: { include_site: false },
    credentials: [
      {
        type: "cookie",
        name: COOKIE_NAME,
        attributes: cookieAttributes(secure),
      },
    ],
  });
  response.cookies.set(COOKIE_NAME, token, sessionCookieOptions(secure, lifetime));
  response.headers.set("cache-control", "no-store");
  if (challenge) {
    response.headers.set("Secure-Session-Challenge", `"${challenge}";id="${id}"`);
  }
  return response;
}

function cookieAttributes(secure: boolean) {
  return secure ? "Path=/; Secure; HttpOnly; SameSite=Lax" : "Path=/; HttpOnly; SameSite=Lax";
}

export function requestIsHttps(request: { headers: Headers; url?: string; nextUrl?: { protocol: string } }) {
  const forwarded = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim().toLowerCase();
  if (forwarded === "https") return true;
  if (forwarded === "http") return false;
  if (request.nextUrl) return request.nextUrl.protocol === "https:";
  return request.url ? new URL(request.url).protocol === "https:" : false;
}

function registrationChallenge(sessionToken: string) {
  const exp = Date.now() + CHALLENGE_MS;
  const nonce = randomBytes(16).toString("base64url");
  const body = `${exp}.${nonce}`;
  const mac = createHmac("sha256", jwtSecretKey()).update(`reg.${sessionToken}.${body}`).digest("base64url");
  return `${body}.${mac}`;
}

function registrationChallengeValid(challenge: string, sessionToken: string) {
  const parts = challenge.split(".");
  if (parts.length !== 3) return false;
  const [expRaw, nonce, mac] = parts;
  const exp = Number(expRaw);
  if (!Number.isFinite(exp) || exp < Date.now() || exp > Date.now() + CHALLENGE_MS + 5_000) return false;
  if (!/^[A-Za-z0-9_-]{16,}$/.test(nonce)) return false;
  const expected = createHmac("sha256", jwtSecretKey())
    .update(`reg.${sessionToken}.${expRaw}.${nonce}`)
    .digest("base64url");
  if (expected.length !== mac.length) return false;
  return timingSafeEqual(Buffer.from(expected), Buffer.from(mac));
}

async function currentSessionToken() {
  const { cookies } = await import("next/headers");
  return (await cookies()).get(COOKIE_NAME)?.value || "";
}

async function proofFrom(request: Request) {
  const header = request.headers.get("secure-session-response")?.trim() || "";
  if (header) return header.length <= 8_000 ? header : "";
  const body = (await request.text()).trim();
  if (body.length <= 8_000 && /^ey[\w-]+\.[\w-]+\.[\w-]+$/.test(body)) return body;
  return "";
}

async function verifyRegistration(token: string, sessionToken: string) {
  const verified = await readProof(token, true);
  if (!verified) return null;
  if (!registrationChallengeValid(verified.jti, sessionToken)) return null;
  return verified.jwk;
}

async function verifyRefresh(token: string, jwk: PublicJwk, challenge: string) {
  const verified = await readProof(token, false, jwk);
  return Boolean(verified && verified.jti === challenge);
}

async function readProof(token: string, registration: boolean, stored?: PublicJwk) {
  if (!token || token.length > 8_000) return null;
  try {
    const header = decodeProtectedHeader(token);
    if (header.alg !== "ES256" || header.typ !== "dbsc+jwt") return null;
    const embedded = publicJwkOf(header.jwk);
    if (registration) {
      if (!embedded) return null;
    } else if (header.jwk || !stored) {
      return null;
    }
    const jwk = registration ? embedded : stored;
    if (!jwk) return null;
    const key = await importJWK(jwk, "ES256");
    const { payload } = await jwtVerify(token, key, { algorithms: ["ES256"] });
    if (typeof payload.jti !== "string" || !payload.jti) return null;
    return { jti: payload.jti, jwk };
  } catch {
    return null;
  }
}

function publicJwkOf(value: unknown): PublicJwk | null {
  if (!value || typeof value !== "object") return null;
  const jwk = value as Record<string, unknown>;
  if (jwk.kty !== "EC" || jwk.crv !== "P-256") return null;
  if (typeof jwk.x !== "string" || typeof jwk.y !== "string") return null;
  if (jwk.x.length > 128 || jwk.y.length > 128) return null;
  if ("d" in jwk) return null;
  return { kty: "EC", crv: "P-256", x: jwk.x, y: jwk.y };
}

function parseStoredJwk(value: string): PublicJwk | null {
  try {
    return publicJwkOf(JSON.parse(value));
  } catch {
    return null;
  }
}

async function tooMany(request: Request) {
  const ip = clientIpFromHeaders(request.headers);
  const limit = await hitLimit(`aparelho:${ip}`, 30, 60_000);
  if (!limit.limited) return null;
  return new NextResponse(null, {
    status: 429,
    headers: { "cache-control": "no-store", "retry-after": String(limit.retryAfterSec) },
  });
}

function empty(status: number) {
  return new NextResponse(null, { status, headers: { "cache-control": "no-store" } });
}

function stopped() {
  const response = NextResponse.json({ continue: false });
  response.headers.set("cache-control", "no-store");
  return response;
}
