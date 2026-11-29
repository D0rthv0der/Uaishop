"use client";

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader, type SiteSession } from "@/components/SiteHeader";
import { PriceMonitorTick } from "@/components/PriceMonitorTick";
import { isSessionGatedPath } from "@/lib/loginPath";

function isAuthPath(pathname: string) {
  return pathname.startsWith("/auth");
}

type StartViewTransition = (callback: () => Promise<void> | void) => {
  finished: Promise<void>;
};

function viewTransition() {
  return (document as Document & { startViewTransition?: StartViewTransition }).startViewTransition;
}

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function canUseViewTransition() {
  return typeof viewTransition() === "function" && !prefersReducedMotion();
}

function samePage(url: URL) {
  return url.pathname === location.pathname;
}

export function AppChrome({
  session,
  children,
}: {
  session: SiteSession;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const arrived = useRef<(() => void) | null>(null);
  const entered = useRef(false);
  const [pageEnter, setPageEnter] = useState("");

  useLayoutEffect(() => {
    arrived.current?.();
    arrived.current = null;
    // Comparar não usa translate: evita desalinhamento da tabela no mobile.
    const animate =
      entered.current && !canUseViewTransition() && pathname !== "/comparar";
    entered.current = true;
    setPageEnter(animate ? "page-enter" : "");
  }, [pathname]);

  useEffect(() => {
    if (!canUseViewTransition()) return;

    function go(destination: string) {
      const path = new URL(destination, location.origin).pathname;
      // Navegação completa: o servidor decide. O cache do Next reabria a tela de entrar
      // mesmo com a sessão ainda válida.
      if (isSessionGatedPath(path) || path === "/auth/login" || path.startsWith("/auth/login/")) {
        window.location.assign(destination);
        return;
      }
      const start = viewTransition();
      if (!start) {
        router.push(destination);
        return;
      }
      const transition = start.call(document, () => {
        return new Promise<void>((resolve) => {
          const timer = window.setTimeout(resolve, 1800);
          arrived.current = () => {
            window.clearTimeout(timer);
            resolve();
          };
          router.push(destination);
        });
      });
      transition.finished.catch(() => {});
    }

    function onClick(event: MouseEvent) {
      if (event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const anchor = (event.target as Element | null)?.closest("a");
      if (!anchor || anchor.target === "_blank" || anchor.hasAttribute("download")) return;
      const raw = anchor.getAttribute("href");
      if (!raw || raw.startsWith("#")) return;
      const url = new URL(anchor.href, location.href);
      if (url.origin !== location.origin || samePage(url)) return;
      event.preventDefault();
      go(`${url.pathname}${url.search}${url.hash}`);
    }

    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [router]);

  if (isAuthPath(pathname)) {
    return (
      <main
        id="conteudo"
        key={pathname}
        className={`flex min-h-dvh flex-1 flex-col ${pageEnter}`}
        tabIndex={-1}
      >
        {children}
      </main>
    );
  }

  return (
    <div className="flex min-h-dvh w-full flex-1 flex-col overflow-x-clip">
      <PriceMonitorTick enabled={Boolean(session) && !session?.isAdmin} />
      <SiteHeader session={session} />
      <main
        id="conteudo"
        key={pathname}
        className={`flex flex-grow flex-col ${pageEnter}`}
        tabIndex={-1}
      >
        {children}
      </main>
      <SiteFooter admin={Boolean(session?.isAdmin)} loggedIn={Boolean(session)} />
    </div>
  );
}
