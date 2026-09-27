import {
  PRICE_MONITOR_INTERVAL_MS,
  runPeriodicPriceMonitor,
} from "@/lib/priceMonitor";

let started = false;

export function startPriceMonitor() {
  if (started) return;
  started = true;

  const run = async () => {
    try {
      await runPeriodicPriceMonitor();
    } catch (error) {
      console.error("Monitor periódico de preço:", error);
    }
  };

  setTimeout(run, 15_000);
  setInterval(run, PRICE_MONITOR_INTERVAL_MS);
}
