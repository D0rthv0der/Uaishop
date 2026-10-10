import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function requireDbAdmin() {
  const session = await getSession();
  if (!session?.userId) return null;
  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: { is_admin: true, is_active: true },
  });
  if (!user?.is_admin || !user.is_active) return null;
  return session;
}
