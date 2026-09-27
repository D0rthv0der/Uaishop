export function listingYear(tractor: {
  ano_fabricacao?: number | null;
  model: { ano: number };
}) {
  return tractor.ano_fabricacao ?? tractor.model.ano;
}
