"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Bell } from "lucide-react";
import { tickPriceMonitor } from "@/app/actions/notification";

const POLL_MS = 5 * 60 * 1000;

export function NotificationBell({
  collapsed,
  initialUnread,
}: {
  collapsed: boolean;
  initialUnread: number;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [unread, setUnread] = useState(initialUnread);
  const isActive = pathname === "/notificacoes";

  useEffect(() => {
    setUnread(initialUnread);
  }, [initialUnread]);

  useEffect(() => {
    async function tick() {
      const result = await tickPriceMonitor();
      if (typeof result.unread === "number") {
        setUnread(result.unread);
        router.refresh();
      }
    }

    const id = window.setInterval(tick, POLL_MS);
    return () => window.clearInterval(id);
  }, [router]);

  return (
    <Link
      href="/notificacoes"
      title="Notificações"
      className={`relative flex items-center rounded-lg font-medium transition-colors ${
        collapsed ? "justify-center px-0 py-3" : "gap-3 px-4 py-3"
      } ${
        isActive
          ? `bg-primary-50 text-primary-800 ${
              collapsed ? "" : "border-r-4 border-primary-700"
            }`
          : "text-earth-600 hover:bg-earth-50 hover:text-earth-900"
      }`}
    >
      <span className="relative flex-shrink-0">
        <Bell className="w-5 h-5" />
        {unread > 0 && (
          <span className="absolute -top-1.5 -right-1.5 min-w-4 h-4 px-1 rounded-full bg-accent-500 text-white text-[10px] font-bold leading-4 text-center">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </span>
      {!collapsed && <span className="truncate">Notificações</span>}
    </Link>
  );
}
