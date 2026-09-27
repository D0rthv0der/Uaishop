import { describe, expect, it } from "vitest";
import { HOUR_RANGES, parseHourFaixas } from "@/lib/hourRanges";
import { PRICE_RANGES, parsePriceFaixas } from "@/lib/priceRanges";

describe("faixas de preço e horas", () => {
  it("ignora vazio, espaços e ids desconhecidos", () => {
    expect(parsePriceFaixas(null)).toEqual([]);
    expect(parsePriceFaixas("  , nope ")).toEqual([]);
    expect(parseHourFaixas(undefined)).toEqual([]);
    expect(parseHourFaixas("")).toEqual([]);
  });

  it("devolve as faixas conhecidas na ordem do catálogo", () => {
    expect(parsePriceFaixas("acima-500, ate-100").map((faixa) => faixa.id)).toEqual([
      "ate-100",
      "acima-500",
    ]);
    expect(parseHourFaixas(" 2000-3000 , ate-1000 ").map((faixa) => faixa.label)).toEqual([
      "Até 1.000 h",
      "2.000 h - 3.000 h",
    ]);
    expect(PRICE_RANGES).toHaveLength(6);
    expect(HOUR_RANGES).toHaveLength(6);
  });
});
