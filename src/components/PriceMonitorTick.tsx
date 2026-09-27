"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { tickPriceMonitor } from "@/app/actions/notification";

const TICK_INTERVAL_MS = 5 * 60 * 1000;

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

    void tick();
    const id = window.setInterval(tick, TICK_INTERVAL_MS);
    return () => window.clearInterval(id);
  }, [enabled, router]);

  return null;
}
