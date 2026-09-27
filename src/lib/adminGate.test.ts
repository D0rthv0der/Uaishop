import { describe, expect, it } from "vitest";
import { ADMIN_HOME, isAdminPage } from "@/lib/adminGate";

describe("isAdminPage", () => {
  it("reconhece marcas e modelos, inclusive rotas internas", () => {
    expect(ADMIN_HOME).toBe("/admin/marcas");
    expect(isAdminPage("/admin/marcas")).toBe(true);
    expect(isAdminPage("/admin/marcas/nova")).toBe(true);
    expect(isAdminPage("/admin/modelos")).toBe(true);
  });

  it("deixa de fora o restante do site", () => {
    expect(isAdminPage("/admin")).toBe(false);
    expect(isAdminPage("/tratores")).toBe(false);
    expect(isAdminPage("/admin/marcas-antiga")).toBe(false);
  });
});
