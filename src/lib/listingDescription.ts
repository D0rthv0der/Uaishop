export function listingDescription(descricao: string, historico?: string | null) {
  const history = historico?.trim();
  if (!history) return descricao;
  if (descricao.includes(history)) return descricao;
  return `${descricao}\n\nHistórico de manutenção:\n${history}`;
}
