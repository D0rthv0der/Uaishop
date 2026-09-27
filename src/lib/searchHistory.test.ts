// @vitest-environment jsdom

import { beforeEach, describe, expect, it } from "vitest";
import {
  SEARCH_HISTORY_KEY,
  addSearchHistory,
  clearSearchHistory,
  readSearchHistory,
  removeSearchHistory,
} from "@/lib/searchHistory";

describe("histórico de busca", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("ignora vazio, JSON inválido e valor que não é lista", () => {
    expect(readSearchHistory()).toEqual([]);
    localStorage.setItem(SEARCH_HISTORY_KEY, "{");
    expect(readSearchHistory()).toEqual([]);
    localStorage.setItem(SEARCH_HISTORY_KEY, JSON.stringify({ q: "valtra" }));
    expect(readSearchHistory()).toEqual([]);
  });

  it("guarda no topo, não repete a mesma busca e limita a 8", () => {
    addSearchHistory("  valtra  ");
    addSearchHistory("VALTRA");
    addSearchHistory("john deere");
    expect(readSearchHistory()).toEqual(["john deere", "VALTRA"]);

    for (let i = 0; i < 10; i += 1) addSearchHistory(`busca ${i}`);
    expect(readSearchHistory()).toHaveLength(8);
    expect(readSearchHistory()[0]).toBe("busca 9");
  });

  it("remove um termo e limpa tudo", () => {
    addSearchHistory("Valtra");
    addSearchHistory("Fendt");
    expect(removeSearchHistory(" valtra ")).toEqual(["Fendt"]);
    clearSearchHistory();
    expect(readSearchHistory()).toEqual([]);
    expect(addSearchHistory("   ")).toEqual([]);
  });
});
