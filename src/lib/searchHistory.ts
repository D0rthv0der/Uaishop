export const SEARCH_HISTORY_KEY = "uaishop-search-history";
const MAX_ITEMS = 8;

function normalize(query: string) {
  return query.trim().replace(/\s+/g, " ");
}

export function readSearchHistory(): string[] {
  try {
    const raw = localStorage.getItem(SEARCH_HISTORY_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is string => typeof item === "string")
      .map(normalize)
      .filter(Boolean)
      .slice(0, MAX_ITEMS);
  } catch {
    return [];
  }
}

export function addSearchHistory(query: string): string[] {
  const value = normalize(query);
  if (!value) return readSearchHistory();
  const next = [
    value,
    ...readSearchHistory().filter((item) => item.toLowerCase() !== value.toLowerCase()),
  ].slice(0, MAX_ITEMS);
  localStorage.setItem(SEARCH_HISTORY_KEY, JSON.stringify(next));
  return next;
}

export function removeSearchHistory(query: string): string[] {
  const value = normalize(query).toLowerCase();
  const next = readSearchHistory().filter((item) => item.toLowerCase() !== value);
  localStorage.setItem(SEARCH_HISTORY_KEY, JSON.stringify(next));
  return next;
}

export function clearSearchHistory() {
  localStorage.removeItem(SEARCH_HISTORY_KEY);
}
