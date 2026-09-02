import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";
import NotificacoesClient from "./NotificacoesClient";
import { runPeriodicPriceMonitor } from "@/lib/priceMonitor";

export default async function NotificacoesPage() {
  const session = await getSession();
  if (!session) redirect("/auth/login");

  await runPeriodicPriceMonitor(true);

  const notifications = await prisma.notification.findMany({
    where: { user_id: session.userId },
    include: { tractor: { select: { titulo: true } } },
    orderBy: { created_at: "desc" },
    take: 50,
  });

  return (
    <div className="p-8 max-w-4xl mx-auto w-full">
      <div className="mb-8">
        <h1 className="text-3xl font-extrabold text-earth-900">Notificações</h1>
        <p className="text-earth-500 mt-1">
          Avisos de redução de preço nos tratores que você favoritou.
        </p>
      </div>
      <NotificacoesClient
        items={notifications.map((n) => ({
          id: n.id,
          tractorId: n.tractor_id,
          titulo: n.titulo,
          mensagem: n.mensagem,
          lida: n.lida,
          createdAt: n.created_at.toISOString(),
          tractorTitulo: n.tractor.titulo,
        }))}
      />
    </div>
  );
}
