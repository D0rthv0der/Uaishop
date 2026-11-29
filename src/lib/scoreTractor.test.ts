import { describe, expect, it } from "vitest";
import { scoreTractor } from "@/lib/scoreTractor";

const respostas = {
  tamanho: "",
  cultura: "",
  terreno: "",
  orcamento: "",
  tipoServico: "",
};

describe("faixa de potência", () => {
  it("ainda pontua quando área e cultura puxam para lados opostos", () => {
    const pequenaComGraos = scoreTractor(
      {
        preco: 180000,
        tipo_servico: "Plantio",
        model: { potencia: 92, tracao: "4x4" },
      },
      { ...respostas, tamanho: "pequena", cultura: "graos" }
    );
    const grandeComHorta = scoreTractor(
      {
        preco: 180000,
        tipo_servico: "Plantio",
        model: { potencia: 100, tracao: "4x4" },
      },
      { ...respostas, tamanho: "grande", cultura: "hortifruti" }
    );

    expect(pequenaComGraos).toBeGreaterThan(50);
    expect(grandeComHorta).toBeGreaterThan(50);
  });
});
