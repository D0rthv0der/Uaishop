import type { Prisma } from "@prisma/client";
import { parseHourFaixas } from "@/lib/hourRanges";
import { parsePriceFaixas } from "@/lib/priceRanges";
import { listingCoverImages } from "@/lib/listingMedia";
import { plainLine } from "@/lib/textGuard";

export type CatalogSearchParams = {
  filters?: string;
  q?: string;
  ano?: string;
  potencia_min?: string;
  potencia_max?: string;
  tracao?: string;
  transmissao?: string;
  combustivel?: string;
  tipo_servico?: string;
  preco_min?: string;
  preco_max?: string;
  preco_faixa?: string;
  marca?: string;
  estado?: string;
  horas_min?: string;
  horas_max?: string;
  horas_faixa?: string;
  ordem?: string;
};

const LISTING_KEYS: (keyof CatalogSearchParams)[] = [
  "q",
  "ano",
  "potencia_min",
  "potencia_max",
  "tracao",
  "transmissao",
  "combustivel",
  "tipo_servico",
  "preco_min",
  "preco_max",
  "preco_faixa",
  "marca",
  "estado",
  "horas_min",
  "horas_max",
  "horas_faixa",
  "ordem",
  "filters",
];

export function catalogSearchText(value: string | undefined) {
  return plainLine(value || "", 80);
}

export function catalogQueryString(params: CatalogSearchParams) {
  const search = new URLSearchParams();
  for (const key of LISTING_KEYS) {
    const raw = params[key]?.trim();
    if (!raw) continue;
    const value = key === "q" ? catalogSearchText(raw) : raw;
    if (value) search.set(key, value);
  }
  return search.toString();
}

export function hasCatalogFilters(params: CatalogSearchParams) {
  return LISTING_KEYS.some((key) => Boolean(params[key]?.trim()));
}

function addRangeOr(
  where: Prisma.TractorWhereInput,
  field: "preco" | "horas_uso",
  faixas: { min: number | null; max: number | null }[]
) {
  if (faixas.length === 0) return;
  const currentAnd = where.AND;
  const andList = Array.isArray(currentAnd)
    ? currentAnd
    : currentAnd
      ? [currentAnd]
      : [];
  where.AND = [
    ...andList,
    {
      OR: faixas.map((faixa) => {
        const filter: Prisma.FloatFilter = {};
        if (faixa.min != null) filter.gte = faixa.min;
        if (faixa.max != null) filter.lte = faixa.max;
        return { [field]: filter };
      }),
    },
  ];
}

export const publicListingWhere = {
  is_active: true,
  user: { is_active: true },
  model: { is_active: true, brand: { is_active: true } },
} satisfies Prisma.TractorWhereInput;

/** Teto para comparar / apoio-decisão (evita carregar o inventário inteiro). */
export const DECISION_TRACTOR_LIMIT = 120;

export function buildTractorWhere(
  params: CatalogSearchParams
): Prisma.TractorWhereInput {
  const where: Prisma.TractorWhereInput = { ...publicListingWhere };
  const modelWhere: Prisma.ModelWhereInput = {};

  if (params.ano) {
    const ano = parseInt(params.ano, 10);
    if (!Number.isNaN(ano)) {
      where.AND = [
        {
          OR: [
            { ano_fabricacao: ano },
            { AND: [{ ano_fabricacao: null }, { model: { is: { ano } } }] },
          ],
        },
      ];
    }
  }
  if (params.tracao) modelWhere.tracao = params.tracao;
  if (params.transmissao) modelWhere.transmissao = params.transmissao;
  if (params.combustivel) modelWhere.combustivel = params.combustivel;
  const marcaNome = params.marca?.trim();

  const potMin = params.potencia_min
    ? parseFloat(params.potencia_min)
    : undefined;
  const potMax = params.potencia_max
    ? parseFloat(params.potencia_max)
    : undefined;
  if (
    (potMin !== undefined && !Number.isNaN(potMin)) ||
    (potMax !== undefined && !Number.isNaN(potMax))
  ) {
    modelWhere.potencia = {};
    if (potMin !== undefined && !Number.isNaN(potMin)) {
      modelWhere.potencia.gte = potMin;
    }
    if (potMax !== undefined && !Number.isNaN(potMax)) {
      modelWhere.potencia.lte = potMax;
    }
  }

  if (Object.keys(modelWhere).length > 0 || marcaNome) {
    // Preserva is_active de modelo/marca do publicListingWhere (não sobrescrever).
    where.model = {
      is_active: true,
      ...modelWhere,
      brand: {
        is_active: true,
        ...(marcaNome
          ? { nome: { contains: marcaNome, mode: "insensitive" as const } }
          : {}),
      },
    };
  }

  if (params.tipo_servico) {
    where.tipo_servico = {
      nome: { contains: params.tipo_servico, mode: "insensitive" },
    };
  }

  const priceFaixas = parsePriceFaixas(params.preco_faixa);
  if (priceFaixas.length > 0) {
    addRangeOr(where, "preco", priceFaixas);
  } else {
    const precoMin = params.preco_min ? parseFloat(params.preco_min) : undefined;
    const precoMax = params.preco_max ? parseFloat(params.preco_max) : undefined;
    if (
      (precoMin !== undefined && !Number.isNaN(precoMin)) ||
      (precoMax !== undefined && !Number.isNaN(precoMax))
    ) {
      where.preco = {};
      if (precoMin !== undefined && !Number.isNaN(precoMin)) {
        where.preco.gte = precoMin;
      }
      if (precoMax !== undefined && !Number.isNaN(precoMax)) {
        where.preco.lte = precoMax;
      }
    }
  }

  const hourFaixas = parseHourFaixas(params.horas_faixa);
  if (hourFaixas.length > 0) {
    addRangeOr(where, "horas_uso", hourFaixas);
  } else {
    const horasMin = params.horas_min ? parseFloat(params.horas_min) : undefined;
    const horasMax = params.horas_max ? parseFloat(params.horas_max) : undefined;
    if (
      (horasMin !== undefined && !Number.isNaN(horasMin)) ||
      (horasMax !== undefined && !Number.isNaN(horasMax))
    ) {
      where.horas_uso = {};
      if (horasMin !== undefined && !Number.isNaN(horasMin)) {
        where.horas_uso.gte = horasMin;
      }
      if (horasMax !== undefined && !Number.isNaN(horasMax)) {
        where.horas_uso.lte = horasMax;
      }
    }
  }

  if (params.estado?.trim()) {
    where.cidade = { estado_uf: params.estado.trim().toUpperCase() };
  }

  const q = catalogSearchText(params.q);
  if (q) {
    // Sem `descricao` (texto longo / ILIKE caro). UF de 2 letras usa igualdade.
    const searchOr: Prisma.TractorWhereInput[] = [
      { titulo: { contains: q, mode: "insensitive" } },
      { cidade: { nome: { contains: q, mode: "insensitive" } } },
      { tipo_servico: { nome: { contains: q, mode: "insensitive" } } },
      { model: { nome: { contains: q, mode: "insensitive" } } },
      { model: { brand: { nome: { contains: q, mode: "insensitive" } } } },
    ];
    if (/^[a-z]{2}$/i.test(q)) {
      searchOr.push({ cidade: { estado: { uf: q.toUpperCase() } } });
    } else {
      searchOr.push({
        cidade: { estado: { uf: { contains: q, mode: "insensitive" } } },
      });
    }
    where.OR = searchOr;
  }

  return where;
}

export function tractorOrderBy(
  ordem?: string
): Prisma.TractorOrderByWithRelationInput {
  switch (ordem) {
    case "preco_asc":
      return { preco: "asc" };
    case "preco_desc":
      return { preco: "desc" };
    case "ano_desc":
      return { ano_fabricacao: "desc" };
    case "horas_asc":
      return { horas_uso: "asc" };
    default:
      return { created_at: "desc" };
  }
}

export const tractorCardInclude = {
  model: { include: { brand: true } },
  cidade: { include: { estado: true } },
  tipo_servico: true,
  images: listingCoverImages,
} satisfies Prisma.TractorInclude;
