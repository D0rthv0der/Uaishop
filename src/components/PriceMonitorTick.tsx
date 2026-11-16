"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { tickPriceMonitor } from "@/app/actions/notification";

const TICK_INTERVAL_MS = 5 * 60 * 1000;
const FIRST_TICK_DELAY_MS = 45_000;

export function PriceMonitorTick({ enabled }: { enabled: boolean }) {
  const router = useRouter();
  const running = useRef(false);

  useEffect(() => {
    if (!enabled) return;

    async function tick() {
      if (running.current) return;
      running.current = true;
      try {
        const result = await tickPriceMonitor();
        if (result.created > 0) router.refresh();
      } catch (error) {
        console.error("Falha ao verificar quedas de preço:", error);
      } finally {
        running.current = false;
      }
    }

    // Não disputa com o primeiro paint da página.
    const first = window.setTimeout(() => {
      void tick();
    }, FIRST_TICK_DELAY_MS);
    const id = window.setInterval(tick, TICK_INTERVAL_MS);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(id);
    };
  }, [enabled, router]);

  return null;
}
