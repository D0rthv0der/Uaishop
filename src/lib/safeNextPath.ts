/** Caminho interno relativo seguro para redirecionar após login. */
export function safeNextPath(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const value = raw.trim();
  if (!value.startsWith("/")) return null;
  if (value.startsWith("//")) return null;
  if (value.includes("://")) return null;
  if (value.includes("\\")) return null;
  const pathOnly = value.split(/[?#]/)[0];
  // Destino de login não pode ser a própria tela de entrar: isso prende quem já tem sessão.
  if (pathOnly === "/auth" || pathOnly.startsWith("/auth/")) return null;
  return value;
}
