export const NEW_LISTING_DAYS = 14;

export function newListingCutoff(now = Date.now()) {
  return new Date(now - NEW_LISTING_DAYS * 24 * 60 * 60 * 1000);
}

export function mapPreviousPrices(
  drops: { tractor_id: string; preco_anterior: number; preco_novo: number }[]
) {
  const previousPrice = new Map<string, { anterior: number; novo: number }>();
  for (const drop of drops) {
    if (previousPrice.has(drop.tractor_id)) continue;
    if (drop.preco_anterior > drop.preco_novo) {
      previousPrice.set(drop.tractor_id, {
        anterior: drop.preco_anterior,
        novo: drop.preco_novo,
      });
    }
  }
  return previousPrice;
}

function sameMoney(a: number, b: number) {
  return Math.abs(a - b) < 0.01;
}

export function highlightPreviousPrice(
  previousPrice: Map<string, { anterior: number; novo: number }>,
  tractorId: string,
  currentPrice: number,
  storedPrevious?: number | null
) {
  if (typeof storedPrevious === "number" && storedPrevious > currentPrice) {
    return storedPrevious;
  }
  const drop = previousPrice.get(tractorId);
  // Só usa o aviso se o preço da queda ainda for o preço atual.
  if (!drop || !sameMoney(drop.novo, currentPrice) || drop.anterior <= currentPrice) {
    return null;
  }
  return drop.anterior;
}

export function priceDropHighlight(preco: number, precoAnterior?: number | null) {
  const dropped =
    typeof precoAnterior === "number" && precoAnterior > preco;
  const discount = dropped
    ? Math.round((1 - preco / precoAnterior) * 100)
    : 0;
  return { dropped, discount };
}
