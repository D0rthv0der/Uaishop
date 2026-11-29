import { describe, expect, it } from "vitest";
import {
  isAuthRequiredMessage,
  isSessionGatedPath,
  loginPath,
  sessionAwareHref,
} from "@/lib/loginPath";

describe("loginPath", () => {
  it("preserva destino interno", () => {
    expect(loginPath("/anuncios/novo")).toBe("/auth/login?next=%2Fanuncios%2Fnovo");
    expect(loginPath("/apoio-decisao")).toBe("/auth/login?next=%2Fapoio-decisao");
  });

  it("recusa destino inválido", () => {
    expect(loginPath("https://evil.test")).toBe("/auth/login");
    expect(loginPath(null)).toBe("/auth/login");
  });
});

describe("sessionAwareHref", () => {
  it("manda deslogado ao login nas rotas protegidas", () => {
    expect(isSessionGatedPath("/apoio-decisao")).toBe(true);
    expect(isSessionGatedPath("/anuncios/abc")).toBe(false);
    expect(isSessionGatedPath("/anuncios/abc/editar")).toBe(true);
    expect(sessionAwareHref("/apoio-decisao", false)).toBe("/auth/login?next=%2Fapoio-decisao");
    expect(sessionAwareHref("/apoio-decisao", true)).toBe("/apoio-decisao");
  });
});

describe("isAuthRequiredMessage", () => {
  it("reconhece mensagens de autenticação", () => {
    expect(isAuthRequiredMessage("Entre na sua conta para continuar.")).toBe(true);
    expect(isAuthRequiredMessage("Acesso negado.")).toBe(false);
    expect(isAuthRequiredMessage("Preencha os campos.")).toBe(false);
  });
});
