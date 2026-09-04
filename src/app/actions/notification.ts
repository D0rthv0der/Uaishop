"use server";

import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import { runPeriodicPriceMonitor } from "@/lib/priceMonitor";

export async function tickPriceMonitor() {
  const session = await getSession();
  if (!session) {
    return { error: "Entre na sua conta para continuar.", unread: 0 };
  }

  await runPeriodicPriceMonitor();

  const unread = await prisma.notification.count({
    where: { user_id: session.userId, lida: false },
  });

  revalidatePath("/notificacoes");
  revalidatePath("/favoritos");
  return { success: true, unread };
}

export async function markNotificationRead(notificationId: string) {
  const session = await getSession();
  if (!session) {
    return { error: "Entre na sua conta para continuar." };
  }

  const notification = await prisma.notification.findUnique({
    where: { id: notificationId },
  });

  if (!notification || notification.user_id !== session.userId) {
    return { error: "Notificação não encontrada." };
  }

  await prisma.notification.update({
    where: { id: notificationId },
    data: { lida: true },
  });

  revalidatePath("/notificacoes");
  return { success: true };
}

export async function markAllNotificationsRead() {
  const session = await getSession();
  if (!session) {
    return { error: "Entre na sua conta para continuar." };
  }

  await prisma.notification.updateMany({
    where: { user_id: session.userId, lida: false },
    data: { lida: true },
  });

  revalidatePath("/notificacoes");
  return { success: true };
}
