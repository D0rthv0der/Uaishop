import { describe, expect, it } from "vitest";
import { splitDocumento } from "@/lib/documento";

describe("splitDocumento", () => {
  it("aceita documento vazio", () => {
    expect(splitDocumento("")).toEqual({ cpf: null, cnpj: null });
    expect(splitDocumento(null)).toEqual({ cpf: null, cnpj: null });
  });

  it("separa CPF e CNPJ válidos", () => {
    expect(splitDocumento("111.444.777-35")).toEqual({
      cpf: "11144477735",
      cnpj: null,
    });
    expect(splitDocumento("11.444.777/0001-61")).toEqual({
      cpf: null,
      cnpj: "11444777000161",
    });
  });

  it("recusa documento inválido", () => {
    expect(splitDocumento("123.456.789-00")).toEqual({
      cpf: null,
      cnpj: null,
      error: "CPF ou CNPJ inválido.",
    });
  });
});
