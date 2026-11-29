import { exportJWK, generateKeyPair, SignJWT, type JWK } from "jose";
import { NextRequest } from "next/server";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { logoutAction } from "@/app/actions/auth";
import { POST as registrar } from "@/app/sessao/registrar/route";
import { POST as renovar } from "@/app/sessao/renovar/route";
import { encrypt, getSession } from "@/lib/auth";
import { registrationHeader } from "@/lib/deviceSession";
import { proxy } from "@/proxy";
import { prisma } from "@/lib/prisma";
import { cleanupTestData, createUser, ensureBasics, signIn } from "@/test/db";
import { clearHttpMocks, getMockCookie, setMockCookie, setMockHeader } from "@/test/next-mocks";

const NAVEGADOR = "NavegadorTeste";

async function chave() {
  const pair = await generateKeyPair("ES256", { extractable: true });
  const jwk = await exportJWK(pair.publicKey);
  return { ...pair, jwk };
}

async function prova(privateKey: CryptoKey, jwk: JWK | undefined, jti: string) {
  const header: { alg: "ES256"; typ: "dbsc+jwt"; jwk?: JWK } = { alg: "ES256", typ: "dbsc+jwt" };
  if (jwk) header.jwk = jwk;
  return new SignJWT({ jti }).setProtectedHeader(header).sign(privateKey);
}

function cookieDaResposta(response: Response) {
  const raw = response.headers.get("set-cookie") || "";
  const match = raw.match(/(?:^|,\s*)session=([^;]+)/);
  return match?.[1] ? decodeURIComponent(match[1]) : "";
}

describe("sessão presa ao aparelho", () => {
  beforeEach(async () => {
    clearHttpMocks();
    setMockHeader("user-agent", NAVEGADOR);
    await ensureBasics();
    await cleanupTestData();
  });
  afterAll(cleanupTestData);

  it("renova só com a chave do aparelho e recusa o cookie antigo", async () => {
    const user = await createUser({ email: "aparelho@teste.uaishop.local" });
    await signIn(user);
    const longa = getMockCookie("session") || "";
    const par = await chave();
    const pedido = new Request("https://localhost/sessao/registrar", {
      method: "POST",
      headers: {
        "x-forwarded-proto": "https",
        "secure-session-response": await prova(par.privateKey, par.jwk, desafio(longa)),
      },
    });
    const registro = await registrar(pedido);
    expect(registro.status).toBe(200);
    const corpo = await registro.json();
    const curta = cookieDaResposta(registro);
    expect(corpo.session_identifier).toEqual(expect.any(String));
    expect(corpo.refresh_url).toBe("/sessao/renovar");
    expect(curta).not.toBe("");
    const maxAge = Number(
      (registro.headers.get("set-cookie") || "").match(/Max-Age=(\d+)/)?.[1] || "0"
    );
    expect(maxAge).toBeGreaterThan(600);
    // Cookie longo sem ds continua válido até o navegador trocar pelo vinculado.
    expect(await getSession()).toMatchObject({ userId: user.id });

    setMockCookie("session", curta);
    expect(await getSession()).toMatchObject({ userId: user.id });

    const sv = (await prisma.user.findUniqueOrThrow({ where: { id: user.id } })).session_version;
    setMockCookie(
      "session",
      await encrypt({
        userId: user.id,
        email: user.email,
        sv,
        ds: "aparelho-errado",
      })
    );
    expect(await getSession()).toBeNull();
    setMockCookie("session", curta);

    const deNovo = await registrar(
      new Request("https://localhost/sessao/registrar", {
        method: "POST",
        headers: {
          "x-forwarded-proto": "https",
          "secure-session-response": await prova(par.privateKey, par.jwk, desafio(curta)),
        },
      })
    );
    expect(deNovo.status).toBe(200);
    expect(await deNovo.json()).toEqual({ continue: false });

    const semProva = await renovar(
      new Request("https://localhost/sessao/renovar", {
        method: "POST",
        headers: { "sec-secure-session-id": corpo.session_identifier, "x-forwarded-proto": "https" },
      })
    );
    expect(semProva.status).toBe(403);
    const desafioNovo = (semProva.headers.get("secure-session-challenge") || "").match(/^"([^"]+)"/)?.[1] || "";
    expect(desafioNovo).not.toBe("");

    const outra = await chave();
    const recusada = await renovar(
      new Request("https://localhost/sessao/renovar", {
        method: "POST",
        headers: {
          "sec-secure-session-id": corpo.session_identifier,
          "x-forwarded-proto": "https",
          "secure-session-response": await prova(outra.privateKey, undefined, desafioNovo),
        },
      })
    );
    expect(recusada.status).toBe(403);
    expect(cookieDaResposta(recusada)).toBe("");

    const desafioCerto = (recusada.headers.get("secure-session-challenge") || "").match(/^"([^"]+)"/)?.[1] || "";
    const renovada = await renovar(
      new Request("https://localhost/sessao/renovar", {
        method: "POST",
        headers: {
          "sec-secure-session-id": corpo.session_identifier,
          "x-forwarded-proto": "https",
          "secure-session-response": await prova(par.privateKey, undefined, desafioCerto),
        },
      })
    );
    expect(renovada.status).toBe(200);
    expect(cookieDaResposta(renovada)).not.toBe("");

    setMockCookie("session", cookieDaResposta(renovada));
    await expect(logoutAction()).rejects.toThrow("REDIRECT:/auth/login");
    const depois = await renovar(
      new Request("https://localhost/sessao/renovar", {
        method: "POST",
        headers: {
          "sec-secure-session-id": corpo.session_identifier,
          "x-forwarded-proto": "https",
          "secure-session-response": await prova(par.privateKey, undefined, desafioCerto),
        },
      })
    );
    expect(depois.status).toBe(401);
    expect(await prisma.deviceSession.count({ where: { user_id: user.id } })).toBe(0);
  });

  it("encerra a sessão quando o aparelho vinculado não existe mais", async () => {
    const user = await createUser({ email: "aparelho-sumiu@teste.uaishop.local" });
    const sv = (await prisma.user.findUniqueOrThrow({ where: { id: user.id } })).session_version;
    const device = await prisma.deviceSession.create({
      data: {
        id: "aparelho-teste",
        user_id: user.id,
        session_version: sv,
        public_jwk: "{}",
        expira_em: new Date(Date.now() + 60 * 60 * 1000),
      },
    });
    setMockCookie(
      "session",
      await encrypt({ userId: user.id, email: user.email, sv, ds: device.id })
    );
    expect(await getSession()).toMatchObject({ userId: user.id });

    await prisma.deviceSession.delete({ where: { id: device.id } });
    expect(await getSession()).toBeNull();
  });

  it("só oferece o vínculo em https", async () => {
    const user = await createUser({ email: "https@teste.uaishop.local" });
    await signIn(user);
    const token = getMockCookie("session") || "";
    const https = await proxy(
      new NextRequest("https://localhost/", {
        headers: { "x-forwarded-proto": "https", cookie: `session=${token}`, host: "localhost" },
      })
    );
    expect(https.headers.get("secure-session-registration") || "").toMatch(
      /^\(ES256\);path="\/sessao\/registrar";challenge="\d+\.[\w-]+\.[\w-]+"$/
    );

    const http = await proxy(
      new NextRequest("http://localhost/", {
        headers: { cookie: `session=${token}`, host: "localhost" },
      })
    );
    expect(http.headers.get("secure-session-registration")).toBeNull();
  });
});

function desafio(token: string) {
  const header = registrationHeader(token);
  return header.match(/challenge="([^"]+)"/)?.[1] || "";
}
