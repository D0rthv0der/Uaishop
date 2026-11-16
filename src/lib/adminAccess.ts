import { getSession } from "@/lib/auth";

/** Confia no isAdmin já resolvido por getSession (evita 2º findUnique). */
export async function requireDbAdmin() {
  const session = await getSession();
  if (!session?.userId || !session.isAdmin) return null;
  return session;
}
