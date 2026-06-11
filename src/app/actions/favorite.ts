"use server";

import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { revalidatePath } from "next/cache";

export async function toggleFavorite(tractorId: string) {
  const session = await getSession();
  if (!session) {
    return { error: "Você precisa estar autenticado para adicionar aos favoritos." };
  }

  const existing = await prisma.favorite.findUnique({
    where: {
      user_id_tractor_id: {
        user_id: session.userId,
        tractor_id: tractorId,
      },
    },
  });

  if (existing) {
    await prisma.favorite.delete({
      where: { id: existing.id },
    });
  } else {
    const tractor = await prisma.tractor.findUnique({
      where: { id: tractorId },
      select: { preco: true },
    });
    
    if (tractor) {
      await prisma.favorite.create({
        data: {
          user_id: session.userId,
          tractor_id: tractorId,
          preco_no_momento: tractor.preco,
        },
      });
    }
  }

  revalidatePath("/");
  revalidatePath(`/anuncios/${tractorId}`);
  return { success: true };
}
