import { describe, expect, it } from "vitest";
import { serviceOperationImage, sortTipoServicos } from "@/lib/operationTypes";

describe("sortTipoServicos", () => {
  it("tira colheita e segue a ordem da vitrine", () => {
    const ordenados = sortTipoServicos([
      { nome: "Colheita" },
      { nome: "Pecuária" },
      { nome: "Plantio" },
      { nome: "Outro serviço" },
      { nome: "Preparo de Solo" },
    ]);
    expect(ordenados.map((item) => item.nome)).toEqual([
      "Preparo de Solo",
      "Plantio",
      "Pecuária",
      "Outro serviço",
    ]);
  });

  it("desempata serviços fora da lista pelo nome", () => {
    expect(sortTipoServicos([{ nome: "Zeta" }, { nome: "Alfa" }]).map((item) => item.nome)).toEqual([
      "Alfa",
      "Zeta",
    ]);
  });
});

describe("serviceOperationImage", () => {
  it("acha a imagem pelo nome, com ou sem acento", () => {
    expect(serviceOperationImage("Preparo de solo")).toBe("/images/hero-1.webp");
    expect(serviceOperationImage("Pecuária")).toBe("/images/operacoes/pecuaria.webp");
    expect(serviceOperationImage("Misto")).toBe("/images/hero-3.webp");
    expect(serviceOperationImage("Pulverização")).toBe("/images/home-hero-campo.webp");
  });
});
