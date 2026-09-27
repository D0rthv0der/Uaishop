import { describe, expect, it } from "vitest";
import {
  DECISION_MIN_SCORE,
  recommendTractors,
  scoreTractor,
  type DecisionAnswers,
  type ScoreableTractor,
} from "@/lib/scoreTractor";

const baseAnswers: DecisionAnswers = {
  tamanho: "pequena",
  cultura: "",
  terreno: "plano",
  orcamento: "",
  tipoServico: "",
};

function tractor(partial: Partial<ScoreableTractor> = {}): ScoreableTractor {
  return {
    preco: partial.preco ?? 80_000,
    tipo_servico: partial.tipo_servico ?? "Plantio",
    model: {
      potencia: partial.model?.potencia ?? 45,
      tracao: partial.model?.tracao ?? "4x4",
    },
  };
}

describe("scoreTractor", () => {
  it("dá nota alta quando a potência cabe na propriedade pequena", () => {
    expect(scoreTractor(tractor(), baseAnswers)).toBe(95);
  });

  it("penaliza potência fora da faixa e dá crédito parcial na borda", () => {
    expect(scoreTractor(tractor({ model: { potencia: 200, tracao: "4x4" } }), baseAnswers)).toBe(25);
    expect(scoreTractor(tractor({ model: { potencia: 100, tracao: "4x4" } }), baseAnswers)).toBe(70);
  });

  it("soma tração 4x4 em terreno irregular e desconta a 2x2", () => {
    const irregular = { ...baseAnswers, terreno: "irregular" };
    expect(scoreTractor(tractor({ model: { potencia: 80, tracao: "4x4" } }), irregular)).toBe(100);
    expect(scoreTractor(tractor({ model: { potencia: 80, tracao: "2x2" } }), irregular)).toBe(87);
  });

  it("aproxima o tipo de serviço e o orçamento", () => {
    const comServico = { ...baseAnswers, tipoServico: "plantio" };
    expect(scoreTractor(tractor(), comServico)).toBe(100);
    expect(scoreTractor(tractor({ tipo_servico: "Transporte" }), comServico)).toBe(90);

    const noOrcamento = { ...baseAnswers, orcamento: "100000" };
    expect(scoreTractor(tractor({ preco: 90_000 }), noOrcamento)).toBe(100);
    expect(scoreTractor(tractor({ preco: 110_000 }), noOrcamento)).toBe(97);
    expect(scoreTractor(tractor({ preco: 200_000 }), noOrcamento)).toBe(75);
    expect(scoreTractor(tractor(), { ...baseAnswers, orcamento: "0" })).toBe(95);
  });

  it("ajusta a faixa para propriedade média, café, hortifruti e pecuária", () => {
    expect(
      scoreTractor(tractor({ model: { potencia: 80, tracao: "4x4" } }), {
        ...baseAnswers,
        tamanho: "media",
        cultura: "cafe",
      })
    ).toBe(95);
    expect(
      scoreTractor(tractor(), { ...baseAnswers, cultura: "hortifruti" })
    ).toBe(95);
    expect(
      scoreTractor(tractor({ model: { potencia: 100, tracao: "4x4" } }), {
        ...baseAnswers,
        tamanho: "media",
        cultura: "pecuaria",
        terreno: "ondulado",
      })
    ).toBe(94);
  });

  it("sobe a potência mínima para lavoura grande de grãos", () => {
    const graos: DecisionAnswers = {
      ...baseAnswers,
      tamanho: "grande",
      cultura: "graos",
    };
    expect(scoreTractor(tractor({ model: { potencia: 110, tracao: "4x4" } }), graos)).toBe(81);
  });
});

describe("recommendTractors", () => {
  it("remove quem fica abaixo da nota mínima e ordena do mais compatível", () => {
    const fraco = tractor({ model: { potencia: 200, tracao: "4x4" } });
    const forte = tractor();
    const lista = recommendTractors([fraco, forte], baseAnswers);

    expect(DECISION_MIN_SCORE).toBe(45);
    expect(lista).toHaveLength(1);
    expect(lista[0].compatibility).toBe(95);
    expect(lista[0].model.potencia).toBe(45);
  });

  it("aceita uma nota mínima diferente", () => {
    const lista = recommendTractors(
      [tractor({ model: { potencia: 200, tracao: "4x2" } })],
      baseAnswers,
      20
    );
    expect(lista).toHaveLength(1);
    expect(lista[0].compatibility).toBe(25);
  });
});
