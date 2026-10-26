"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader, type SiteSession } from "@/components/SiteHeader";
import { PriceMonitorTick } from "@/components/PriceMonitorTick";

function isAuthPath(pathname: string) {
  return pathname.startsWith("/auth");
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
      <main id="conteudo" className="flex min-h-dvh flex-1 flex-col" tabIndex={-1}>
        {children}
      </main>
    );
  }

  return (
    <div className="flex min-h-dvh w-full flex-1 flex-col overflow-x-clip">
      <PriceMonitorTick enabled={Boolean(session) && !session?.isAdmin} />
      <SiteHeader session={session} />
      <main id="conteudo" className="flex flex-grow flex-col" tabIndex={-1}>
        {children}
      </main>
      <SiteFooter admin={Boolean(session?.isAdmin)} />
    </div>
  );
}
