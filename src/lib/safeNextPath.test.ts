import { describe, expect, it } from "vitest";
import { safeNextPath } from "@/lib/safeNextPath";

describe("safeNextPath", () => {
  it("aceita caminhos internos relativos", () => {
    expect(safeNextPath("/apoio-decisao")).toBe("/apoio-decisao");
    expect(safeNextPath("/comparar?ids=1")).toBe("/comparar?ids=1");
  });

  it("recusa destinos externos ou ambíguos", () => {
    expect(safeNextPath("https://evil.test")).toBeNull();
    expect(safeNextPath("//evil.test")).toBeNull();
    expect(safeNextPath("apoio-decisao")).toBeNull();
    expect(safeNextPath("\\apoio")).toBeNull();
    expect(safeNextPath("/auth/login")).toBeNull();
    expect(safeNextPath("/auth/login?next=%2Ffavoritos")).toBeNull();
    expect(safeNextPath(null)).toBeNull();
  });
});
