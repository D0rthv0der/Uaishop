import { describe, expect, it } from "vitest";
import { ESTADOS_BR, formatLocalizacao } from "@/lib/estados";

describe("estados", () => {
  it("lista as 27 unidades e formata cidade com UF", () => {
    expect(ESTADOS_BR).toHaveLength(27);
    expect(ESTADOS_BR.map((estado) => estado.uf)).toContain("MG");
    expect(ESTADOS_BR.map((estado) => estado.uf)).toContain("DF");
    expect(
      formatLocalizacao({ nome: "Rio Verde", estado: { uf: "GO" } })
    ).toBe("Rio Verde - GO");
  });
});
