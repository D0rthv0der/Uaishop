"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { logoutAction } from "@/app/actions/auth";
import {
  Tractor,
  ArrowLeftRight,
  Lightbulb,
  Megaphone,
  Heart,
  Settings,
  LogOut,
} from "lucide-react";
import { NotificationBell } from "@/components/NotificationBell";

function ChevronIcon({ direction }: { direction: "left" | "right" }) {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {direction === "left" ? (
        <path d="M15 6 L9 12 L15 18" />
      ) : (
        <path d="M9 6 L15 12 L9 18" />
      )}
    </svg>
  );
}

const STORAGE_KEY = "uaishop-sidebar-collapsed";

export function Sidebar({
  session,
  unreadNotifications = 0,
}: {
  session: any;
  unreadNotifications?: number;
}) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === "true") setCollapsed(true);
    setReady(true);
  }, []);

  function toggleCollapsed() {
    setCollapsed((prev) => {
      const next = !prev;
      localStorage.setItem(STORAGE_KEY, String(next));
      return next;
    });
  }

  if (pathname.startsWith("/auth")) return null;

  let navItems: { name: string; href: string; icon: React.ReactNode }[] = [];

  if (session?.isAdmin) {
    navItems = [
      {
        name: "Admin (Marcas)",
        href: "/admin/marcas",
        icon: <Settings className="w-5 h-5" />,
      },
      {
        name: "Admin (Modelos)",
        href: "/admin/modelos",
        icon: <Settings className="w-5 h-5" />,
      },
    ];
  } else {
    navItems = [
      { name: "Tratores", href: "/", icon: <Tractor className="w-5 h-5" /> },
      {
        name: "Comparação",
        href: "/comparar",
        icon: <ArrowLeftRight className="w-5 h-5" />,
      },
      {
        name: "Recomendações",
        href: "/apoio-decisao",
        icon: <Lightbulb className="w-5 h-5" />,
      },
    ];

    if (session) {
      navItems.push({
        name: "Meus Anúncios",
        href: "/anuncios",
        icon: <Megaphone className="w-5 h-5" />,
      });
      navItems.push({
        name: "Favoritos",
        href: "/favoritos",
        icon: <Heart className="w-5 h-5" />,
      });
    }
  }

  const logoHref = session?.isAdmin ? "/admin/marcas" : "/";

  return (
    <aside
      className={`bg-white border-r border-earth-200 flex flex-col h-screen sticky top-0 transition-[width] duration-300 ease-in-out ${
        collapsed ? "w-[4.5rem]" : "w-64"
      } ${ready ? "opacity-100" : "opacity-0"}`}
    >
      <div
        className={`border-b border-earth-100 flex-shrink-0 flex items-center gap-2 ${
          collapsed ? "p-3 flex-col" : "p-4 pl-5"
        }`}
      >
        <Link
          href={logoHref}
          className={`flex items-center gap-2 min-w-0 ${
            collapsed ? "justify-center" : "flex-1"
          }`}
          title="UaiShop"
        >
          <svg
            width="36"
            height="36"
            viewBox="0 0 100 100"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="flex-shrink-0"
          >
            <path
              d="M 35 40 C 35 15, 65 15, 65 40"
              stroke="#d6d3d1"
              strokeWidth="8"
              fill="none"
            />
            <path d="M 50 45 Q 25 45, 20 25 Q 45 20, 50 45" fill="#4ade80" />
            <path d="M 50 45 Q 75 45, 80 25 Q 55 20, 50 45" fill="#4ade80" />
            <path
              d="M 25 45 L 25 65 C 25 90, 75 90, 75 65 L 75 45"
              stroke="#84cc16"
              strokeWidth="16"
              strokeLinecap="round"
              fill="none"
            />
          </svg>
          {!collapsed && (
            <span
              className="text-2xl font-black tracking-tight text-primary-600 truncate"
              style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}
            >
              UaiShop
            </span>
          )}
        </Link>

        <button
          type="button"
          onClick={toggleCollapsed}
          className="flex-shrink-0 p-2 rounded-lg text-earth-500 hover:text-primary-800 hover:bg-earth-50 transition-colors"
          aria-label={collapsed ? "Expandir menu" : "Recolher menu"}
          title={collapsed ? "Expandir menu" : "Recolher menu"}
        >
          {collapsed ? (
            <ChevronIcon direction="right" />
          ) : (
            <ChevronIcon direction="left" />
          )}
        </button>
      </div>

      <nav
        className={`flex-1 overflow-y-auto py-4 flex flex-col gap-1 ${
          collapsed ? "px-2" : "px-3"
        }`}
      >
        {navItems.map((item) => {
          const isActive =
            item.href === "/"
              ? pathname === "/"
              : pathname === item.href ||
                (item.href !== "/" && pathname.startsWith(item.href + "/"));
          return (
            <Link
              key={item.name}
              href={item.href}
              title={item.name}
              className={`flex items-center rounded-lg font-medium transition-colors ${
                collapsed ? "justify-center px-0 py-3" : "gap-3 px-4 py-3"
              } ${
                isActive
                  ? `bg-primary-50 text-primary-800 ${
                      collapsed ? "" : "border-r-4 border-primary-700"
                    }`
                  : "text-earth-600 hover:bg-earth-50 hover:text-earth-900"
              }`}
            >
              <span className="flex-shrink-0">{item.icon}</span>
              {!collapsed && <span className="truncate">{item.name}</span>}
            </Link>
          );
        })}
        {session && !session.isAdmin && (
          <NotificationBell
            collapsed={collapsed}
            initialUnread={unreadNotifications}
          />
        )}
      </nav>

      {session && (
        <div className={`border-t border-earth-200 ${collapsed ? "p-2" : "p-3"}`}>
          <Link
            href="/perfil"
            title="Editar perfil"
            className={`w-full flex items-center rounded-lg font-medium transition-colors mb-1 ${
              collapsed ? "justify-center p-2" : "gap-3 px-3 py-2"
            } ${
              pathname === "/perfil"
                ? "bg-primary-50 text-primary-800"
                : "text-earth-800 hover:bg-earth-50 hover:text-primary-800"
            }`}
          >
            <div className="w-9 h-9 rounded-full bg-primary-100 overflow-hidden flex items-center justify-center text-primary-800 font-bold text-sm flex-shrink-0">
              {session.foto_perfil ? (
                <img
                  src={session.foto_perfil}
                  alt={session.nome || "Perfil"}
                  className="w-full h-full object-cover"
                />
              ) : (
                String(session.nome || "U")
                  .charAt(0)
                  .toUpperCase()
              )}
            </div>
            {!collapsed && (
              <span className="truncate text-sm font-medium">
                {session.nome || "Meu perfil"}
              </span>
            )}
          </Link>
          <form action={logoutAction} className="w-full">
            <button
              type="submit"
              title="Sair da conta"
              className={`w-full flex items-center rounded-lg font-medium text-earth-600 hover:bg-red-50 hover:text-red-600 transition-colors ${
                collapsed ? "justify-center p-3" : "gap-3 px-4 py-3"
              }`}
            >
              <LogOut className="w-5 h-5 flex-shrink-0" />
              {!collapsed && <span>Sair</span>}
            </button>
          </form>
        </div>
      )}
    </aside>
  );
}
