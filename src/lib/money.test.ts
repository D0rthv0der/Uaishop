import { describe, expect, it } from "vitest";
import { formatBRL } from "@/lib/money";

describe("formatBRL", () => {
  it("formata real com separador brasileiro", () => {
    expect(formatBRL(0)).toMatch(/R\$\s*0,00/);
    expect(formatBRL(1234.5)).toMatch(/R\$\s*1\.234,50/);
    expect(formatBRL(100000)).toMatch(/R\$\s*100\.000,00/);
  });
});
