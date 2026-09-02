"use client";

import Link from "next/link";
import { Bell, Tractor } from "lucide-react";
import { markAllNotificationsRead, markNotificationRead } from "@/app/actions/notification";
import { useRouter } from "next/navigation";
import { useState } from "react";

type Item = {
  id: string;
  tractorId: string;
  titulo: string;
  mensagem: string;
  lida: boolean;
  createdAt: string;
  tractorTitulo: string;
};

function formatWhen(iso: string) {
  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(new Date(iso));
}

export default function NotificacoesClient({ items }: { items: Item[] }) {
  const router = useRouter();
  const [list, setList] = useState(items);
  const [loading, setLoading] = useState(false);

  async function markOne(id: string) {
    await markNotificationRead(id);
    setList((prev) => prev.map((i) => (i.id === id ? { ...i, lida: true } : i)));
    router.refresh();
  }

  async function markAll() {
    setLoading(true);
    await markAllNotificationsRead();
    setList((prev) => prev.map((i) => ({ ...i, lida: true })));
    setLoading(false);
    router.refresh();
  }

  if (list.length === 0) {
    return (
      <div className="text-center py-20 bg-white rounded-xl border border-earth-200 shadow-sm">
        <Bell className="w-16 h-16 text-earth-300 mx-auto mb-4" />
        <h3 className="text-lg font-bold text-earth-900">Nenhuma notificação</h3>
        <p className="mt-2 text-earth-500 mb-6">
          Quando um trator favoritado baixar de preço, o aviso aparece aqui.
        </p>
        <Link
          href="/favoritos"
          className="inline-block bg-primary-700 hover:bg-primary-800 text-white font-bold px-5 py-2.5 rounded-lg"
        >
          Ver favoritos
        </Link>
      </div>
    );
  }

  const unreadCount = list.filter((i) => !i.lida).length;

  return (
    <div className="space-y-4">
      {unreadCount > 0 && (
        <div className="flex justify-end">
          <button
            type="button"
            disabled={loading}
            onClick={markAll}
            className="text-sm font-bold text-primary-700 hover:text-primary-800"
          >
            Marcar todas como lidas
          </button>
        </div>
      )}

      {list.map((item) => (
        <div
          key={item.id}
          className={`bg-white rounded-xl border shadow-sm p-5 ${
            item.lida ? "border-earth-200" : "border-accent-500"
          }`}
        >
          <div className="flex items-start gap-3">
            <Tractor className="w-5 h-5 text-primary-700 mt-0.5 flex-shrink-0" />
            <div className="min-w-0 flex-grow">
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
                <h3 className="font-bold text-earth-900">{item.titulo}</h3>
                <span className="text-xs text-earth-500 whitespace-nowrap">
                  {formatWhen(item.createdAt)}
                </span>
              </div>
              <p className="text-sm text-earth-600 mt-1">{item.mensagem}</p>
              <div className="mt-4 flex flex-wrap gap-3">
                <Link
                  href={`/anuncios/${item.tractorId}`}
                  onClick={() => {
                    if (!item.lida) void markOne(item.id);
                  }}
                  className="bg-primary-700 hover:bg-primary-800 text-white font-bold px-4 py-2 rounded-lg text-sm"
                >
                  Ver anúncio
                </Link>
                {!item.lida && (
                  <button
                    type="button"
                    onClick={() => markOne(item.id)}
                    className="bg-white border border-earth-300 text-earth-700 hover:bg-earth-50 font-semibold px-4 py-2 rounded-lg text-sm"
                  >
                    Marcar como lida
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
