import type { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { canViewSite, hasDevAccess, isPrivateOrDevHost } from "@/lib/siteAccess";

function request(url: string, init?: { cookie?: string; host?: string }) {
  const nextUrl = new URL(url);
  return {
    headers: {
      get(name: string) {
        if (name.toLowerCase() === "host") return init?.host ?? nextUrl.host;
        return null;
      },
    },
    nextUrl,
    cookies: {
      get() {
        return init?.cookie ? { value: init.cookie } : undefined;
      },
    },
  } as unknown as NextRequest;
}

describe("isPrivateOrDevHost", () => {
  it("reconhece loopback, rede local e faixas reservadas", () => {
    for (const host of [
      "localhost",
      "127.0.0.1",
      "::1",
      "[::1]",
      "maquina.local",
      "fazenda.ts.net",
      "::ffff:10.1.2.3",
      "10.0.0.8",
      "192.168.0.20",
      "172.16.0.1",
      "172.31.255.9",
      "100.64.0.1",
      "100.127.0.1",
    ]) {
      expect(isPrivateOrDevHost(host), host).toBe(true);
    }
  });

  it("trata IP público e endereço inválido como fechado", () => {
    for (const host of ["8.8.8.8", "172.15.0.1", "172.32.0.1", "100.63.0.1", "100.128.0.1", "1.2.3", "999.1.1.1"]) {
      expect(isPrivateOrDevHost(host), host).toBe(false);
    }
  });
});

describe("acesso ao site", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("abre fora de produção e quando o site é público", () => {
    vi.stubEnv("NODE_ENV", "development");
    expect(canViewSite(request("http://exemplo.com/"))).toBe(true);

    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("SITE_ACCESS", "public");
    expect(canViewSite(request("http://exemplo.com/"))).toBe(true);
  });

  it("em produção só abre host privado ou quem tem a chave", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("SITE_ACCESS", "dev");
    vi.stubEnv("DEV_ACCESS_KEY", "chave-local");

    expect(canViewSite(request("http://exemplo.com/", { host: "exemplo.com" }))).toBe(false);
    expect(canViewSite(request("http://localhost:3000/", { host: "localhost:3000" }))).toBe(true);
    expect(
      canViewSite(request("http://exemplo.com/?acesso=chave-local", { host: "exemplo.com" }))
    ).toBe(false);
    expect(
      hasDevAccess(request("http://exemplo.com/", { host: "exemplo.com", cookie: "chave-local" }))
    ).toBe(true);
    expect(hasDevAccess(request("http://exemplo.com/", { host: "exemplo.com", cookie: "outra" }))).toBe(
      false
    );
  });

  it("não libera pela chave quando ela não está configurada", () => {
    vi.stubEnv("DEV_ACCESS_KEY", "");
    expect(hasDevAccess(request("http://exemplo.com/?acesso=qualquer"))).toBe(false);
  });
});
