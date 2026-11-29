import { describe, expect, it } from "vitest";
import {
  COMPARE_MAX,
  compareReturnPath,
  matchesCompareSearch,
  parseCompareIds,
  rankCompareValue,
  toggleCompareSelection,
  type CompareTractor,
} from "@/lib/compareTractors";

function tractor(partial: Partial<CompareTractor> & Pick<CompareTractor, "id" | "titulo">): CompareTractor {
  return {
    preco: 100_000,
    horas_uso: 1_000,
    tipo_servico: "Plantio",
    images: [],
    model: {
      nome: "BM125",
      potencia: 125,
      tracao: "4x4",
      transmissao: "Mecânica",
      combustivel: "Diesel",
      brand: { nome: "Valtra" },
    },
    ...partial,
  };
}

describe("rankCompareValue", () => {
  it("fica neutro com menos de dois anúncios ou valores iguais", () => {
    expect(rankCompareValue([10], 10, true, 1)).toBe("neutral");
    expect(rankCompareValue([10, 10], 10, true, 2)).toBe("neutral");
  });

  it("marca o menor preço como melhor e a menor potência como pior", () => {
    expect(rankCompareValue([80, 120, 100], 80, true, 3)).toBe("best");
    expect(rankCompareValue([80, 120, 100], 120, true, 3)).toBe("worst");
    expect(rankCompareValue([80, 120, 100], 100, true, 3)).toBe("neutral");
    expect(rankCompareValue([75, 125], 125, false, 2)).toBe("best");
    expect(rankCompareValue([75, 125], 75, false, 2)).toBe("worst");
  });
});

describe("toggleCompareSelection", () => {
  it("adiciona, remove e trava no limite de três", () => {
    expect(COMPARE_MAX).toBe(3);
    expect(toggleCompareSelection(["a"], "b")).toEqual({
      ids: ["a", "b"],
      limitReached: false,
    });
    expect(toggleCompareSelection(["a", "b"], "a")).toEqual({
      ids: ["b"],
      limitReached: false,
    });
    expect(toggleCompareSelection(["a", "b", "c"], "d")).toEqual({
      ids: ["a", "b", "c"],
      limitReached: true,
    });
  });
});

describe("matchesCompareSearch", () => {
  const anuncio = tractor({ id: "1", titulo: "Valtra BM125 Rio Verde" });

  it("encontra por título, marca ou modelo e ignora busca vazia", () => {
    expect(matchesCompareSearch(anuncio, "   ")).toBe(true);
    expect(matchesCompareSearch(anuncio, "RIO")).toBe(true);
    expect(matchesCompareSearch(anuncio, "valtra")).toBe(true);
    expect(matchesCompareSearch(anuncio, "bm125")).toBe(true);
    expect(matchesCompareSearch(anuncio, "john")).toBe(false);
  });
});

describe("parseCompareIds", () => {
  it("guarda até três ids e monta o retorno do login", () => {
    const ids = "cmu1pfn2r004jtm7ubnvnqgl7,cmu1pfn26004btm7uaoey3ud6,cmu1pfn0v003vtm7u7j65pni9,extraextra";
    expect(parseCompareIds(ids)).toEqual([
      "cmu1pfn2r004jtm7ubnvnqgl7",
      "cmu1pfn26004btm7uaoey3ud6",
      "cmu1pfn0v003vtm7u7j65pni9",
    ]);
    expect(parseCompareIds("curto, ../x, cmu1pfn2r004jtm7ubnvnqgl7")).toEqual([
      "cmu1pfn2r004jtm7ubnvnqgl7",
    ]);
    expect(compareReturnPath(undefined)).toBe("/comparar");
    expect(compareReturnPath(ids)).toBe(
      "/comparar?ids=cmu1pfn2r004jtm7ubnvnqgl7,cmu1pfn26004btm7uaoey3ud6,cmu1pfn0v003vtm7u7j65pni9"
    );
  });
});
