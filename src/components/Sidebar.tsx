"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { logoutAction } from "@/app/actions/auth";
import { UserAvatar } from "@/components/UserAvatar";
import {
  Tractor,
  ArrowLeftRight,
  Lightbulb,
  Megaphone,
  Heart,
  Settings,
  LogOut,
  Menu,
  X,
} from "lucide-react";

type NavItem = {
  name: string;
  href: string;
  icon: React.ReactNode;
  locked?: boolean;
};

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

function LogoMark() {
  return (
    <svg
      width="36"
      height="36"
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="flex-shrink-0"
      aria-hidden="true"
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
  );
}

const STORAGE_KEY = "uaishop-sidebar-collapsed";

export function Sidebar({
  session,
}: {
  session: any;
}) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [ready, setReady] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [lockedFeature, setLockedFeature] = useState<string | null>(null);

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === "true") setCollapsed(true);
    setReady(true);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    setLockedFeature(null);
  }, [pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileOpen(false);
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [mobileOpen]);

  useEffect(() => {
    if (!lockedFeature) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setLockedFeature(null);
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [lockedFeature]);

  function toggleCollapsed() {
    setCollapsed((prev) => {
      const next = !prev;
      localStorage.setItem(STORAGE_KEY, String(next));
      return next;
    });
  }

  if (pathname.startsWith("/auth")) return null;

  const guest = !session;
  let navItems: NavItem[] = [];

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
        name: "Comparar",
        href: "/comparar",
        icon: <ArrowLeftRight className="w-5 h-5" />,
        locked: guest,
      },
      {
        name: "Qual trator comprar",
        href: "/apoio-decisao",
        icon: <Lightbulb className="w-5 h-5" />,
        locked: guest,
      },
      {
        name: "Meus tratores",
        href: "/anuncios",
        icon: <Megaphone className="w-5 h-5" />,
        locked: guest,
      },
      {
        name: "Favoritos",
        href: "/favoritos",
        icon: <Heart className="w-5 h-5" />,
        locked: guest,
      },
    ];
  }

  const logoHref = session?.isAdmin ? "/admin/marcas" : "/";
  const showLabels = mobileOpen || !collapsed;

  return (
    <>
      <header className="md:hidden sticky top-0 z-40 flex h-14 items-center gap-2 border-b border-earth-200 bg-white px-3">
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          className="flex h-11 w-11 items-center justify-center rounded-lg text-earth-700 hover:bg-earth-50"
          aria-label="Abrir menu"
          aria-expanded={mobileOpen}
        >
          <Menu className="w-6 h-6" />
        </button>
        <Link
          href={logoHref}
          className="flex min-w-0 items-center gap-2"
          title="UaiShop"
        >
          <LogoMark />
          <span
            className="truncate text-xl font-black tracking-tight text-primary-600"
            style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}
          >
            UaiShop
          </span>
        </Link>
      </header>

      {mobileOpen && (
        <button
          type="button"
          className="fixed inset-0 z-40 bg-earth-900/40 md:hidden"
          aria-label="Fechar menu"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <aside
        className={`bg-white border-r border-earth-200 flex flex-col transition-[width,transform] duration-300 ease-in-out max-md:fixed max-md:inset-y-0 max-md:left-0 max-md:z-50 max-md:w-72 ${
          mobileOpen ? "max-md:translate-x-0" : "max-md:-translate-x-full"
        } md:sticky md:top-0 md:h-screen ${
          collapsed ? "md:w-[4.5rem]" : "md:w-64"
        } ${ready ? "opacity-100" : "md:opacity-0"}`}
      >
        <div
          className={`border-b border-earth-100 flex-shrink-0 flex items-center gap-2 ${
            collapsed ? "md:p-3 md:flex-col p-4" : "p-4 pl-5"
          }`}
        >
          <Link
            href={logoHref}
            className={`flex items-center gap-2 min-w-0 ${
              collapsed ? "md:justify-center flex-1" : "flex-1"
            }`}
            title="UaiShop"
          >
            <LogoMark />
            {showLabels && (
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
            onClick={() => setMobileOpen(false)}
            className="md:hidden flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-lg text-earth-500 hover:bg-earth-50"
            aria-label="Fechar menu"
          >
            <X className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={toggleCollapsed}
            className="hidden md:flex flex-shrink-0 p-2 rounded-lg text-earth-500 hover:text-primary-800 hover:bg-earth-50 transition-colors"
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
            collapsed ? "md:px-2 px-3" : "px-3"
          }`}
        >
          {navItems.map((item) => {
            const isActive =
              item.href === "/"
                ? pathname === "/"
                : pathname === item.href ||
                  (item.href !== "/" && pathname.startsWith(item.href + "/"));
            const itemClass = `flex items-center min-h-11 rounded-lg font-medium transition-colors w-full text-left ${
              collapsed
                ? "md:justify-center md:px-0 px-4 py-3 gap-3"
                : "gap-3 px-4 py-3"
            } ${
              item.locked
                ? "text-earth-300 hover:bg-earth-50 hover:text-earth-400"
                : isActive
                  ? `bg-primary-50 text-primary-800 ${
                      collapsed ? "md:border-r-0 border-r-4 border-primary-700" : "border-r-4 border-primary-700"
                    }`
                  : "text-earth-600 hover:bg-earth-50 hover:text-earth-900"
            }`;
            const content = (
              <>
                <span className={`flex-shrink-0 ${item.locked ? "opacity-40" : ""}`}>
                  {item.icon}
                </span>
                {showLabels && <span className="truncate">{item.name}</span>}
              </>
            );

            if (item.locked) {
              return (
                <button
                  key={item.name}
                  type="button"
                  title={`${item.name} — entre na conta para usar`}
                  onClick={() => setLockedFeature(item.name)}
                  className={itemClass}
                >
                  {content}
                </button>
              );
            }

            return (
              <Link
                key={item.name}
                href={item.href}
                title={item.name}
                aria-current={isActive ? "page" : undefined}
                className={itemClass}
              >
                {content}
              </Link>
            );
          })}
        </nav>

        {session && (
          <div className={`border-t border-earth-200 ${collapsed ? "md:p-2 p-3" : "p-3"}`}>
            <Link
              href="/perfil"
              title="Editar perfil"
              className={`w-full flex items-center min-w-0 min-h-11 rounded-lg font-medium transition-colors mb-1 ${
                collapsed ? "md:justify-center md:p-2 gap-3 px-3 py-2" : "gap-3 px-3 py-2"
              } ${
                pathname === "/perfil"
                  ? "bg-primary-50 text-primary-800"
                  : "text-earth-800 hover:bg-earth-50 hover:text-primary-800"
              }`}
            >
              <UserAvatar
                src={session.foto_perfil}
                name={session.nome}
                className="w-9 h-9 min-w-9 min-h-9"
              />
              {showLabels && (
                <span className="truncate text-sm font-medium">
                  {session.nome || "Meu perfil"}
                </span>
              )}
            </Link>
            <form action={logoutAction} className="w-full">
              <button
                type="submit"
                title="Sair da conta"
                className={`w-full flex items-center min-h-11 rounded-lg font-medium text-earth-600 hover:bg-red-50 hover:text-red-600 transition-colors ${
                  collapsed ? "md:justify-center md:p-3 gap-3 px-4 py-3" : "gap-3 px-4 py-3"
                }`}
              >
                <LogOut className="w-5 h-5 flex-shrink-0" />
                {showLabels && <span>Sair</span>}
              </button>
            </form>
          </div>
        )}
      </aside>

      {lockedFeature &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50"
            onClick={() => setLockedFeature(null)}
            role="presentation"
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="auth-required-title"
              className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 sm:p-8 relative"
              onClick={(event) => event.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => setLockedFeature(null)}
                className="absolute top-4 right-4 p-2 rounded-lg text-earth-500 hover:bg-earth-100"
                aria-label="Fechar"
              >
                <X className="w-5 h-5" />
              </button>
              <h2
                id="auth-required-title"
                className="text-2xl font-black text-earth-900 mb-2 pr-10"
              >
                Entre para usar
              </h2>
              <p className="text-earth-600 text-base mb-6">
                Para usar <strong>{lockedFeature}</strong>, entre na sua conta
                ou se cadastre.
              </p>
              <div className="flex flex-col sm:flex-row gap-3">
                <Link
                  href="/auth/login"
                  className="flex-1 text-center py-3 px-4 rounded-xl text-sm font-bold text-white bg-primary-700 hover:bg-primary-800 transition-colors"
                >
                  Entrar
                </Link>
                <Link
                  href="/auth/register"
                  className="flex-1 text-center py-3 px-4 rounded-xl text-sm font-bold text-primary-800 bg-primary-50 hover:bg-primary-100 transition-colors"
                >
                  Criar conta
                </Link>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
