export const HOUR_RANGES = [
  { id: "ate-1000", min: null, max: 1_000, label: "Até 1.000 h" },
  { id: "1000-2000", min: 1_000, max: 2_000, label: "1.000 h - 2.000 h" },
  { id: "2000-3000", min: 2_000, max: 3_000, label: "2.000 h - 3.000 h" },
  { id: "3000-4000", min: 3_000, max: 4_000, label: "3.000 h - 4.000 h" },
  { id: "4000-5000", min: 4_000, max: 5_000, label: "4.000 h - 5.000 h" },
  { id: "acima-5000", min: 5_000, max: null, label: "Acima de 5.000 h" },
] as const;

export function parseHourFaixas(raw?: string | null) {
  const ids = new Set(
    (raw ?? "")
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean)
  );
  return HOUR_RANGES.filter((faixa) => ids.has(faixa.id));
}
