import { describe, expect, it } from "vitest";
import { brandInitials, brandLogoSrc, brandSlug, sortHomeBrands } from "@/lib/brandLogo";

describe("marca", () => {
  it("gera o slug e as iniciais", () => {
    expect(brandSlug("Deutz-Fahr")).toBe("deutz-fahr");
    expect(brandSlug("  Massey Ferguson ")).toBe("massey-ferguson");
    expect(brandInitials("John Deere")).toBe("JD");
    expect(brandInitials("Valtra")).toBe("VA");
    expect(brandInitials("  ")).toBe("");
  });

  it("acha o logo empacotado e deixa marca nova sem arquivo", () => {
    expect(brandLogoSrc("New Holland")).toBe("/images/marcas/new-holland.png");
    expect(brandLogoSrc("Marca Nova")).toBeNull();
  });

  it("ordena a faixa da home e manda o resto para o fim", () => {
    const nomes = sortHomeBrands([
      { nome: "Zeta" },
      { nome: "Agrale" },
      { nome: "Valtra" },
      { nome: "John Deere" },
    ]).map((marca) => marca.nome);
    expect(nomes).toEqual(["John Deere", "Valtra", "Agrale", "Zeta"]);
  });
});
