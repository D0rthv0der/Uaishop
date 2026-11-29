import { describe, expect, it } from "vitest";
import { listingCoverImages } from "@/lib/listingMedia";
import { listingDescription } from "@/lib/listingDescription";
import { listingYear } from "@/lib/listingYear";
import {
  NEW_LISTING_DAYS,
  highlightPreviousPrice,
  mapPreviousPrices,
  newListingCutoff,
  priceDropHighlight,
} from "@/lib/listingHighlights";

describe("anúncio novo, ano e descrição", () => {
  it("marca como novo o que entrou nos últimos 14 dias", () => {
    const now = Date.parse("2026-09-27T12:00:00.000Z");
    expect(NEW_LISTING_DAYS).toBe(14);
    expect(newListingCutoff(now).toISOString()).toBe("2026-09-13T12:00:00.000Z");
  });

  it("usa o ano do anúncio e, sem ele, o ano do modelo", () => {
    expect(listingYear({ ano_fabricacao: 2019, model: { ano: 2018 } })).toBe(2019);
    expect(listingYear({ ano_fabricacao: null, model: { ano: 2018 } })).toBe(2018);
  });

  it("anexa o histórico uma vez só", () => {
    expect(listingDescription("Trator revisado.", "  ")).toBe("Trator revisado.");
    expect(listingDescription("Trator revisado.", "Troca de óleo")).toBe(
      "Trator revisado.\n\nHistórico de manutenção:\nTroca de óleo"
    );
    const jaTem = "Trator revisado.\n\nHistórico de manutenção:\nTroca de óleo";
    expect(listingDescription(jaTem, "Troca de óleo")).toBe(jaTem);
  });

  it("pede só a foto de capa do anúncio", () => {
    expect(listingCoverImages).toEqual({
      where: { tipo: "anuncio" },
      take: 1,
      orderBy: { created_at: "asc" },
    });
  });
});

describe("queda de preço", () => {
  it("guarda a primeira queda de cada trator e ignora alta", () => {
    const mapa = mapPreviousPrices([
      { tractor_id: "a", preco_anterior: 120, preco_novo: 100 },
      { tractor_id: "a", preco_anterior: 150, preco_novo: 120 },
      { tractor_id: "b", preco_anterior: 80, preco_novo: 90 },
    ]);
    expect(mapa.get("a")).toEqual({ anterior: 120, novo: 100 });
    expect(mapa.has("b")).toBe(false);
  });

  it("só destaca o preço antigo quando ele ainda é maior", () => {
    const mapa = new Map([["a", { anterior: 120, novo: 100 }]]);
    expect(highlightPreviousPrice(mapa, "a", 100)).toBe(120);
    expect(highlightPreviousPrice(mapa, "a", 110)).toBeNull();
    expect(highlightPreviousPrice(mapa, "a", 120)).toBeNull();
    expect(highlightPreviousPrice(mapa, "z", 10)).toBeNull();
    expect(highlightPreviousPrice(mapa, "z", 10, 15)).toBe(15);
    expect(highlightPreviousPrice(mapa, "a", 130, 140)).toBe(140);
  });

  it("calcula o desconto percentual", () => {
    expect(priceDropHighlight(80, 100)).toEqual({ dropped: true, discount: 20 });
    expect(priceDropHighlight(100, 80)).toEqual({ dropped: false, discount: 0 });
    expect(priceDropHighlight(100, null)).toEqual({ dropped: false, discount: 0 });
    expect(priceDropHighlight(100)).toEqual({ dropped: false, discount: 0 });
  });
});
