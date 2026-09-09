"use server";

import { getSession } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import { runPeriodicPriceMonitor } from "@/lib/priceMonitor";

export async function tickPriceMonitor() {
  const session = await getSession();
  if (!session) {
    return { skipped: true, created: 0 };
  }

  const result = await runPeriodicPriceMonitor();
  if (result.created > 0) {
    revalidatePath("/favoritos");
  }
  return result;
}
