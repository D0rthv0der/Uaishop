export const NEW_LISTING_DAYS = 14;

export function newListingCutoff(now = Date.now()) {
  return new Date(now - NEW_LISTING_DAYS * 24 * 60 * 60 * 1000);
}

export function mapPreviousPrices(
  drops: { tractor_id: string; preco_anterior: number; preco_novo: number }[]
) {
  const previousPrice = new Map<string, number>();
  for (const drop of drops) {
    if (previousPrice.has(drop.tractor_id)) continue;
    if (drop.preco_anterior > drop.preco_novo) {
      previousPrice.set(drop.tractor_id, drop.preco_anterior);
    }
  }
  return previousPrice;
}

export function highlightPreviousPrice(
  previousPrice: Map<string, number>,
  tractorId: string,
  currentPrice: number,
  storedPrevious?: number | null
) {
  if (typeof storedPrevious === "number" && storedPrevious > currentPrice) {
    return storedPrevious;
  }
  const oldPrice = previousPrice.get(tractorId);
  // Fallback: notificações de queda (favoritos) se o anúncio ainda não tiver preco_anterior.
  if (typeof oldPrice === "number" && oldPrice > currentPrice) return oldPrice;
  return null;
}

export function priceDropHighlight(preco: number, precoAnterior?: number | null) {
  const dropped =
    typeof precoAnterior === "number" && precoAnterior > preco;
  const discount = dropped
    ? Math.round((1 - preco / precoAnterior) * 100)
    : 0;
  return { dropped, discount };
}
