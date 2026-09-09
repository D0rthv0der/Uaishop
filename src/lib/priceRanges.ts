export const PRICE_RANGES = [
  { id: "ate-100", min: null, max: 100_000, label: "Até R$ 100.000" },
  { id: "100-200", min: 100_000, max: 200_000, label: "R$ 100.000 - R$ 200.000" },
  { id: "200-300", min: 200_000, max: 300_000, label: "R$ 200.000 - R$ 300.000" },
  { id: "300-400", min: 300_000, max: 400_000, label: "R$ 300.000 - R$ 400.000" },
  { id: "400-500", min: 400_000, max: 500_000, label: "R$ 400.000 - R$ 500.000" },
  { id: "acima-500", min: 500_000, max: null, label: "Acima de R$ 500.000" },
] as const;

export function parsePriceFaixas(raw?: string | null) {
  const ids = new Set(
    (raw ?? "")
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean)
  );
  return PRICE_RANGES.filter((faixa) => ids.has(faixa.id));
}
