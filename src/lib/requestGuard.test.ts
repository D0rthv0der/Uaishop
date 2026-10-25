import { describe, expect, it } from "vitest";
import { decideLimit, hitLimit } from "@/lib/requestGuard";

describe("limite de pedidos", () => {
  it("libera até o máximo e trava o seguinte", () => {
    let marks: number[] = [];
    const start = 1_700_000_000_000;
    for (let i = 0; i < 180; i += 1) {
      const decision = decideLimit(marks, 180, 60_000, start + i);
      expect(decision.limited).toBe(false);
      marks = decision.marks;
    }
    const blocked = decideLimit(marks, 180, 60_000, start + 180);
    expect(blocked.limited).toBe(true);
    expect(blocked.retryAfterSec).toBeGreaterThan(0);
  });

  it("esquece o pedido que saiu da janela", () => {
    const start = 1_700_000_000_000;
    const marks = decideLimit([], 1, 60_000, start).marks;
    const next = decideLimit(marks, 1, 60_000, start + 60_000);
    expect(next.limited).toBe(false);
  });

  it("guarda a contagem na memória durante o teste", async () => {
    const key = `site:teste-${crypto.randomUUID()}`;
    const start = 1_700_000_000_000;
    for (let i = 0; i < 180; i += 1) {
      const result = await hitLimit(key, 180, 60_000, start + i);
      expect(result.limited).toBe(false);
    }
    const blocked = await hitLimit(key, 180, 60_000, start + 180);
    expect(blocked.limited).toBe(true);
    const later = await hitLimit(key, 180, 60_000, start + 60_001);
    expect(later.limited).toBe(false);
  });
});
