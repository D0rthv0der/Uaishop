function normalize(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

export const OPERATION_TYPE_ORDER = [
  "Preparo de Solo",
  "Plantio",
  "Misto/Outros",
  "Transporte",
  "Pecuária",
] as const;

const SERVICE_IMAGES: { match: string; image: string }[] = [
  { match: "preparo", image: "/images/hero-1.webp" },
  { match: "plantio", image: "/images/operacoes/plantio.webp" },
  { match: "transporte", image: "/images/operacoes/transporte.webp" },
  { match: "pecuaria", image: "/images/operacoes/pecuaria.webp" },
  { match: "misto", image: "/images/hero-3.webp" },
];

const ORDER_RANK = new Map(
  OPERATION_TYPE_ORDER.map((nome, index) => [normalize(nome), index])
);

function isHarvestOperation(nome: string) {
  return normalize(nome).includes("colheita");
}

export function sortTipoServicos<T extends { nome: string }>(servicos: T[]): T[] {
  return servicos
    .filter((servico) => !isHarvestOperation(servico.nome))
    .sort((a, b) => {
      const rankA = ORDER_RANK.get(normalize(a.nome)) ?? 99;
      const rankB = ORDER_RANK.get(normalize(b.nome)) ?? 99;
      if (rankA !== rankB) return rankA - rankB;
      return a.nome.localeCompare(b.nome, "pt-BR");
    });
}

export function serviceOperationImage(nome: string) {
  const key = normalize(nome);
  return (
    SERVICE_IMAGES.find((item) => key.includes(item.match))?.image ??
    "/images/home-hero-campo.webp"
  );
}
