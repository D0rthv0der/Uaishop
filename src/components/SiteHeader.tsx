"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ChevronDown, LogOut, Menu, User, UserPlus, X } from "lucide-react";
import { logoutAction } from "@/app/actions/auth";
import { ADMIN_HOME } from "@/lib/adminGate";
import { LogoMark } from "@/components/LogoMark";
import { UserAvatar } from "@/components/UserAvatar";
import { sessionAwareHref } from "@/lib/loginPath";

export type SiteSession = {
  userId: string;
  email?: string;
  nome: string;
  isAdmin?: boolean;
  foto_perfil?: string | null;
} | null;

export function SiteHeader({ session }: { session: SiteSession }) {
  const pathname = usePathname();
  const menuRef = useRef<HTMLDivElement>(null);
  const closeTimer = useRef<number>(0);
  const [open, setOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [menuPath, setMenuPath] = useState(pathname);

  if (menuPath !== pathname) {
    setMenuPath(pathname);
    setOpen(false);
    setAccountOpen(false);
  }

  useEffect(() => {
    return () => window.clearTimeout(closeTimer.current);
  }, []);

  function openAccountMenu() {
    window.clearTimeout(closeTimer.current);
    setAccountOpen(true);
  }

  function closeAccountMenuSoon() {
    window.clearTimeout(closeTimer.current);
    closeTimer.current = window.setTimeout(() => setAccountOpen(false), 150);
  }

  useEffect(() => {
    if (!accountOpen) return;
    function onPointerDown(event: PointerEvent) {
      if (!menuRef.current?.contains(event.target as Node)) {
        setAccountOpen(false);
      }
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setAccountOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [accountOpen]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const admin = Boolean(session?.isAdmin);
  const loggedIn = Boolean(session);
  const anunciarHref = sessionAwareHref("/anuncios/novo", loggedIn);
  const toolLinks = admin
    ? [
        { href: "/admin/marcas", label: "Marcas", active: pathname.startsWith("/admin/marcas"), gated: false },
        { href: "/admin/modelos", label: "Modelos", active: pathname.startsWith("/admin/modelos"), gated: false },
      ]
    : [
        { href: "/tratores", label: "Tratores", active: pathname.startsWith("/tratores"), gated: false },
        {
          href: sessionAwareHref("/anuncios", loggedIn),
          label: "Meus tratores",
          active: pathname === "/anuncios",
          gated: true,
        },
        {
          href: sessionAwareHref("/favoritos", loggedIn),
          label: "Favoritos",
          active: pathname.startsWith("/favoritos"),
          gated: true,
        },
        {
          href: sessionAwareHref("/comparar", loggedIn),
          label: "Comparar",
          active: pathname.startsWith("/comparar"),
          gated: true,
        },
        {
          href: sessionAwareHref("/apoio-decisao", loggedIn),
          label: "Qual trator comprar",
          active: pathname.startsWith("/apoio-decisao"),
          gated: true,
        },
      ];

  function navClass(active: boolean) {
    return `rounded-lg px-2.5 py-2 text-sm font-bold whitespace-nowrap ${
      active
        ? "bg-primary-50 text-primary-800"
        : "text-earth-700 hover:bg-earth-50 hover:text-earth-900"
    }`;
  }

  return (
    <header className="sticky top-0 z-40 border-b border-earth-200 bg-white pt-[env(safe-area-inset-top)]">
      <div className="mx-auto flex h-14 max-w-7xl items-center gap-3 px-4 sm:h-16 sm:gap-4 sm:px-6">
        <Link href={admin ? ADMIN_HOME : "/"} className="flex min-w-0 items-center gap-2" title="UaiShop">
          <LogoMark size={32} />
          <span className="truncate text-lg font-black tracking-tight text-primary-700 sm:text-xl">
            UaiShop
          </span>
        </Link>

        <nav className="hidden min-w-0 items-center gap-0.5 overflow-x-auto lg:flex">
          {!admin && (
            <Link
              href={anunciarHref}
              prefetch={loggedIn}
              className={navClass(pathname.startsWith("/anuncios/novo"))}
            >
              Anunciar
            </Link>
          )}
          {toolLinks.map((link) => (
            <Link
              key={link.label}
              href={link.href}
              prefetch={link.gated ? loggedIn : undefined}
              aria-current={link.active ? "page" : undefined}
              className={navClass(link.active)}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto hidden items-center gap-2 lg:flex">
          {session ? (
            <div className="relative" ref={menuRef}>
              <button
                type="button"
                onClick={() => setAccountOpen((v) => !v)}
                className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-earth-50"
                aria-expanded={accountOpen}
                aria-haspopup="menu"
              >
                <UserAvatar
                  src={session.foto_perfil}
                  name={session.nome}
                  className="h-9 w-9 min-h-9 min-w-9"
                />
                <span className="whitespace-nowrap text-sm font-semibold text-earth-800">
                  {session.nome}
                </span>
                <ChevronDown className="h-4 w-4 text-earth-500" />
              </button>
              {accountOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-56 rounded-xl border border-earth-200 bg-white py-2 shadow-lg"
                >
                  {!admin && (
                    <Link
                      href="/perfil"
                      prefetch
                      className="block px-4 py-2.5 text-sm font-medium text-earth-700 hover:bg-earth-50"
                    >
                      Perfil
                    </Link>
                  )}
                  <form action={logoutAction}>
                    <button
                      type="submit"
                      className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-sm font-medium text-earth-600 hover:bg-red-50 hover:text-red-600"
                    >
                      <LogOut className="h-4 w-4" />
                      Sair
                    </button>
                  </form>
                </div>
              )}
            </div>
          ) : (
            <div
              className="relative"
              ref={menuRef}
              onMouseEnter={openAccountMenu}
              onMouseLeave={closeAccountMenuSoon}
            >
              <button
                type="button"
                onClick={openAccountMenu}
                onFocus={openAccountMenu}
                className="flex items-center gap-2 px-2 py-3 text-sm font-bold text-earth-800"
                aria-expanded={accountOpen}
                aria-haspopup="menu"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-earth-100 text-earth-600">
                  <User className="h-4 w-4" />
                </span>
                Entrar
              </button>
              <span
                className={`pointer-events-none absolute inset-x-0 bottom-0 h-0.5 origin-left bg-primary-700 transition-transform ${
                  accountOpen ? "scale-x-100" : "scale-x-0"
                }`}
              />
              {accountOpen ? (
                <div
                  role="menu"
                  className="absolute top-full left-0 z-50 w-56 pt-1"
                >
                  <div className="rounded-xl border border-earth-200 bg-white py-2 shadow-lg">
                    <Link
                      href="/auth/login"
                      role="menuitem"
                      className="flex items-center gap-3 px-4 py-3 text-sm font-medium text-earth-800 hover:bg-earth-50"
                    >
                      <User className="h-4 w-4 text-earth-500" />
                      Entrar
                    </Link>
                    <Link
                      href="/auth/register"
                      role="menuitem"
                      className="flex items-center gap-3 px-4 py-3 text-sm font-medium text-earth-800 hover:bg-earth-50"
                    >
                      <UserPlus className="h-4 w-4 text-earth-500" />
                      Criar conta
                    </Link>
                  </div>
                </div>
              ) : null}
            </div>
          )}
        </div>

        <div className="ml-auto flex items-center gap-1 lg:hidden">
          {!admin && (
            <Link
              href={anunciarHref}
              className="rounded-lg bg-primary-700 px-2.5 py-2 text-xs font-bold text-white hover:bg-primary-800 sm:px-3 sm:text-sm"
            >
              Anunciar
            </Link>
          )}
          <button
            type="button"
            className="flex h-11 w-11 items-center justify-center rounded-lg text-earth-700 hover:bg-earth-50"
            onClick={() => setOpen(true)}
            aria-label="Abrir menu"
            aria-expanded={open}
          >
            <Menu className="h-6 w-6" />
          </button>
        </div>
      </div>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-earth-900/40"
            aria-label="Fechar menu"
            onClick={() => setOpen(false)}
          />
          <div className="absolute inset-y-0 right-0 flex w-80 max-w-[min(88vw,20rem)] flex-col bg-white pb-[env(safe-area-inset-bottom)] shadow-xl">
            <div className="flex items-center justify-between border-b border-earth-100 px-4 py-3">
              <span className="font-black text-earth-900">Menu</span>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="flex h-11 w-11 items-center justify-center rounded-lg text-earth-500 hover:bg-earth-50"
                aria-label="Fechar"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {session && !admin && (
              <Link
                href="/perfil"
                prefetch
                className="flex items-center gap-3 border-b border-earth-100 px-4 py-3"
              >
                <UserAvatar
                  src={session.foto_perfil}
                  name={session.nome}
                  className="h-11 w-11 min-h-11 min-w-11"
                />
                <div className="min-w-0">
                  <p className="truncate font-bold text-earth-900">{session.nome}</p>
                  <p className="text-sm text-earth-500">Ver perfil</p>
                </div>
              </Link>
            )}
            <nav className="flex flex-col gap-1 overflow-y-auto p-3">
              {!admin && (
                <Link
                  href={anunciarHref}
                  prefetch={loggedIn}
                  className="rounded-lg px-4 py-3 font-bold text-earth-800 hover:bg-earth-50"
                >
                  Anunciar
                </Link>
              )}
              {toolLinks.map((link) => (
                <Link
                  key={link.label}
                  href={link.href}
                  prefetch={link.gated ? loggedIn : undefined}
                  className="rounded-lg px-4 py-3 font-medium text-earth-700 hover:bg-earth-50"
                >
                  {link.label}
                </Link>
              ))}
              {session ? (
                <>
                  <form action={logoutAction}>
                    <button
                      type="submit"
                      className="w-full rounded-lg px-4 py-3 text-left font-medium text-earth-600 hover:bg-red-50 hover:text-red-600"
                    >
                      Sair
                    </button>
                  </form>
                </>
              ) : (
                <>
                  <Link href="/auth/login" className="rounded-lg px-4 py-3 font-bold text-earth-800 hover:bg-earth-50">
                    Entrar
                  </Link>
                  <Link
                    href="/auth/register"
                    className="rounded-lg bg-primary-700 px-4 py-3 text-center font-bold text-white"
                  >
                    Criar conta
                  </Link>
                </>
              )}
            </nav>
          </div>
        </div>
      )}
    </header>
  );
}
