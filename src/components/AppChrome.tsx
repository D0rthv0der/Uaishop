"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { Sidebar } from "@/components/Sidebar";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader, type SiteSession } from "@/components/SiteHeader";
import { PriceMonitorTick } from "@/components/PriceMonitorTick";

function isAuthPath(pathname: string) {
  return pathname.startsWith("/auth");
}

function isAdminPath(pathname: string) {
  return pathname.startsWith("/admin");
}

export function AppChrome({
  session,
  children,
}: {
  session: SiteSession;
  children: ReactNode;
}) {
  const pathname = usePathname();

  if (isAuthPath(pathname)) {
    return (
      <main id="conteudo" className="flex min-h-full flex-col" tabIndex={-1}>
        {children}
      </main>
    );
  }

  if (!isAdminPath(pathname)) {
    return (
      <div className="flex min-h-full flex-col overflow-x-clip">
        <PriceMonitorTick enabled={Boolean(session)} />
        <SiteHeader session={session} />
        <main id="conteudo" className="flex flex-grow flex-col" tabIndex={-1}>
          {children}
        </main>
        <SiteFooter />
      </div>
    );
  }

  return (
    <div className="flex min-h-full flex-col lg:flex-row">
      <PriceMonitorTick enabled={Boolean(session)} />
      <Sidebar session={session} />
      <div className="flex min-h-0 min-w-0 flex-grow flex-col overflow-x-hidden lg:min-h-screen">
        <main id="conteudo" className="flex flex-grow flex-col" tabIndex={-1}>
          {children}
        </main>
      </div>
    </div>
  );
}
