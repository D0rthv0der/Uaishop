export const COMPARE_MAX = 3;

export type CompareRank = "best" | "worst" | "neutral";

export type CompareTractor = {
  id: string;
  titulo: string;
  preco: number;
  horas_uso: number;
  tipo_servico: string;
  images: { image_url: string }[];
  model: {
    nome: string;
    potencia: number;
    tracao: string;
    transmissao: string;
    combustivel: string;
    brand: { nome: string };
  };
};

export function rankCompareValue(
  values: number[],
  value: number,
  higherIsWorse: boolean,
  selectedCount: number
): CompareRank {
  if (selectedCount < 2) return "neutral";
  const distinct = [...new Set(values)];
  if (distinct.length <= 1) return "neutral";
  const worst = higherIsWorse ? Math.max(...values) : Math.min(...values);
  const best = higherIsWorse ? Math.min(...values) : Math.max(...values);
  if (value === worst) return "worst";
  if (value === best) return "best";
  return "neutral";
}

export function toggleCompareSelection(
  selectedIds: string[],
  id: string,
  max = COMPARE_MAX
): { ids: string[]; limitReached: boolean } {
  if (selectedIds.includes(id)) {
    return { ids: selectedIds.filter((item) => item !== id), limitReached: false };
  }
  if (selectedIds.length >= max) {
    return { ids: selectedIds, limitReached: true };
  }
  return { ids: [...selectedIds, id], limitReached: false };
}

export function matchesCompareSearch(tractor: CompareTractor, term: string) {
  const query = term.trim().toLowerCase();
  if (!query) return true;
  return (
    tractor.titulo.toLowerCase().includes(query) ||
    tractor.model.brand.nome.toLowerCase().includes(query) ||
    tractor.model.nome.toLowerCase().includes(query)
  );
}
