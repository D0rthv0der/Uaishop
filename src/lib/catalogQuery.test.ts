import { describe, expect, it } from "vitest";
import {
  buildTractorWhere,
  catalogQueryString,
  hasCatalogFilters,
  tractorOrderBy,
} from "@/lib/catalogQuery";

describe("catalogQueryString e hasCatalogFilters", () => {
  it("monta a query só com campos preenchidos", () => {
    expect(
      catalogQueryString({
        q: "  valtra ",
        marca: "",
        estado: "MG",
        ordem: "preco_asc",
      })
    ).toBe("q=valtra&estado=MG&ordem=preco_asc");
    expect(catalogQueryString({})).toBe("");
  });

  it("trata espaço em branco como filtro ausente", () => {
    expect(hasCatalogFilters({})).toBe(false);
    expect(hasCatalogFilters({ q: "   ", marca: "" })).toBe(false);
    expect(hasCatalogFilters({ filters: "1" })).toBe(true);
  });
});

describe("buildTractorWhere", () => {
  it("lista só anúncios ativos quando não há filtro", () => {
    expect(buildTractorWhere({})).toEqual({ is_active: true });
  });

  it("filtra o ano pelo anúncio ou pelo modelo sem ano próprio", () => {
    expect(buildTractorWhere({ ano: "2018" }).AND).toEqual([
      {
        OR: [
          { ano_fabricacao: 2018 },
          { AND: [{ ano_fabricacao: null }, { model: { is: { ano: 2018 } } }] },
        ],
      },
    ]);
    expect(buildTractorWhere({ ano: "abc" }).AND).toBeUndefined();
  });

  it("junta marca, tração, transmissão, combustível e potência no modelo", () => {
    expect(
      buildTractorWhere({
        marca: "  Massey ",
        tracao: "4x4",
        transmissao: "Mecânica",
        combustivel: "Diesel",
        potencia_min: "80",
        potencia_max: "150",
      }).model
    ).toEqual({
      tracao: "4x4",
      transmissao: "Mecânica",
      combustivel: "Diesel",
      brand: { nome: { contains: "Massey", mode: "insensitive" } },
      potencia: { gte: 80, lte: 150 },
    });
  });

  it("ignora potência que não é número e aceita só um dos limites", () => {
    expect(buildTractorWhere({ potencia_min: "abc", potencia_max: "nope" }).model).toBeUndefined();
    expect(buildTractorWhere({ potencia_min: "90" }).model).toEqual({
      potencia: { gte: 90 },
    });
  });

  it("filtra tipo de serviço e estado em maiúsculas", () => {
    const where = buildTractorWhere({ tipo_servico: "Plantio", estado: " mg " });
    expect(where.tipo_servico).toEqual({
      nome: { contains: "Plantio", mode: "insensitive" },
    });
    expect(where.cidade).toEqual({ estado_uf: "MG" });
  });

  it("usa faixas de preço e, sem faixa, o intervalo livre", () => {
    const porFaixa = buildTractorWhere({
      preco_faixa: "ate-100,acima-500",
      preco_min: "1",
    });
    expect(porFaixa.preco).toBeUndefined();
    expect(porFaixa.AND).toEqual([
      {
        OR: [{ preco: { lte: 100_000 } }, { preco: { gte: 500_000 } }],
      },
    ]);

    expect(buildTractorWhere({ preco_min: "1000", preco_max: "9000" }).preco).toEqual({
      gte: 1000,
      lte: 9000,
    });
    expect(buildTractorWhere({ preco_min: "x" }).preco).toBeUndefined();
  });

  it("usa faixas de horas e, sem faixa, o intervalo livre", () => {
    const porFaixa = buildTractorWhere({ horas_faixa: "ate-1000", horas_max: "10" });
    expect(porFaixa.horas_uso).toBeUndefined();
    expect(porFaixa.AND).toEqual([{ OR: [{ horas_uso: { lte: 1_000 } }] }]);

    expect(buildTractorWhere({ horas_min: "100", horas_max: "500" }).horas_uso).toEqual({
      gte: 100,
      lte: 500,
    });
  });

  it("acumula ano e faixa no mesmo AND", () => {
    const where = buildTractorWhere({ ano: "2020", preco_faixa: "100-200" });
    expect(where.AND).toHaveLength(2);
  });

  it("busca o texto em título, descrição, cidade, serviço, modelo e marca", () => {
    const where = buildTractorWhere({ q: " Rio Verde " });
    expect(where.OR).toHaveLength(7);
    expect(where.OR?.[0]).toEqual({
      titulo: { contains: "Rio Verde", mode: "insensitive" },
    });
    expect(where.OR?.[6]).toEqual({
      model: { brand: { nome: { contains: "Rio Verde", mode: "insensitive" } } },
    });
  });
});

describe("tractorOrderBy", () => {
  it("escolhe a ordenação pedida e cai na mais recente", () => {
    expect(tractorOrderBy("preco_asc")).toEqual({ preco: "asc" });
    expect(tractorOrderBy("preco_desc")).toEqual({ preco: "desc" });
    expect(tractorOrderBy("ano_desc")).toEqual({ ano_fabricacao: "desc" });
    expect(tractorOrderBy("horas_asc")).toEqual({ horas_uso: "asc" });
    expect(tractorOrderBy(undefined)).toEqual({ created_at: "desc" });
    expect(tractorOrderBy("outra")).toEqual({ created_at: "desc" });
  });
});
