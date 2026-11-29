"use server";

import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { revalidatePath } from "next/cache";

export async function toggleFavorite(tractorId: string) {
  const session = await getSession();
  if (!session) {
    return { error: "Entre na sua conta para salvar este trator." };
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
      select: {
        preco: true,
        is_active: true,
        user: { select: { is_active: true } },
        model: { select: { is_active: true, brand: { select: { is_active: true } } } },
      },
    });

    if (
      !tractor?.is_active ||
      !tractor.user.is_active ||
      !tractor.model.is_active ||
      !tractor.model.brand.is_active
    ) {
      return { error: "Este anúncio não está disponível para salvar." };
    }

    await prisma.favorite.create({
      data: {
        user_id: session.userId,
        tractor_id: tractorId,
        preco_no_momento: tractor.preco,
      },
    });
  }

  // Ranking “Em alta” atualiza no cache de 60s — evita invalidar home a cada coração.
  revalidatePath("/");
  revalidatePath("/favoritos");
  revalidatePath("/comparar");
  revalidatePath(`/anuncios/${tractorId}`);
  return { success: true };
}

export async function acknowledgePriceDrop(favoriteId: string) {
  const session = await getSession();
  if (!session) {
    return { error: "Entre na sua conta para continuar." };
  }

  const favorite = await prisma.favorite.findUnique({
    where: { id: favoriteId },
    include: { tractor: { select: { preco: true } } },
  });

  if (!favorite || favorite.user_id !== session.userId) {
    return { error: "Favorito não encontrado." };
  }

  await prisma.favorite.update({
    where: { id: favoriteId },
    data: { preco_no_momento: favorite.tractor.preco },
  });

  await prisma.notification.updateMany({
    where: {
      user_id: session.userId,
      tractor_id: favorite.tractor_id,
      tipo: "queda_preco",
      lida: false,
    },
    data: { lida: true },
  });

  revalidatePath("/favoritos");
  return { success: true };
}
