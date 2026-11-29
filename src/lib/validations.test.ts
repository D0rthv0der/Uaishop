import { describe, expect, it } from "vitest";
import {
  MIN_PASSWORD_LENGTH,
  capitalizeName,
  displayPersonName,
  formatPhoneBR,
  isValidCpfCnpj,
  isValidEmail,
  isValidPassword,
  isValidPhone,
  joinPersonName,
  personNameFields,
  phoneDigits,
  whatsAppDigits,
  splitPersonName,
} from "@/lib/validations";

describe("isValidCpfCnpj", () => {
  it("aceita CPF e CNPJ com ou sem máscara", () => {
    expect(isValidCpfCnpj("111.444.777-35")).toBe(true);
    expect(isValidCpfCnpj("11144477735")).toBe(true);
    expect(isValidCpfCnpj("11.444.777/0001-61")).toBe(true);
    expect(isValidCpfCnpj("11444777000161")).toBe(true);
  });

  it("rejeita sequência repetida, tamanho errado e dígito inválido", () => {
    expect(isValidCpfCnpj("111.111.111-11")).toBe(false);
    expect(isValidCpfCnpj("00000000000000")).toBe(false);
    expect(isValidCpfCnpj("123")).toBe(false);
    expect(isValidCpfCnpj("11144477700")).toBe(false);
    expect(isValidCpfCnpj("")).toBe(false);
  });
});

describe("nomes", () => {
  it("capitaliza e mantém partículas em minúsculo", () => {
    expect(capitalizeName("PEDRO DE SOUZA")).toBe("Pedro de Souza");
    expect(capitalizeName("ana da silva e costa")).toBe("Ana da Silva e Costa");
    expect(capitalizeName("")).toBe("");
  });

  it("separa e junta nome e sobrenome", () => {
    expect(splitPersonName("  Maria Clara Souza  ")).toEqual({
      nome: "Maria Clara",
      sobrenome: "Souza",
    });
    expect(splitPersonName("Pedro")).toEqual({ nome: "Pedro", sobrenome: "" });
    expect(splitPersonName("   ")).toEqual({ nome: "", sobrenome: "" });
    expect(joinPersonName("pedro", "santos")).toBe("Pedro Santos");
    expect(joinPersonName("Pedro", "")).toBe("");
    expect(joinPersonName("", "Santos")).toBe("");
  });

  it("mostra o nome completo e preserva sobrenome já separado", () => {
    expect(displayPersonName({ nome: "joão", sobrenome: "da costa" })).toBe(
      "João da Costa"
    );
    expect(displayPersonName({ nome: null, sobrenome: null })).toBe("");
    expect(
      personNameFields({ nome: "Maria Souza", sobrenome: "Oliveira" })
    ).toEqual({ nome: "Maria Souza", sobrenome: "Oliveira" });
    expect(personNameFields({ nome: "Maria Souza", sobrenome: "  " })).toEqual({
      nome: "Maria",
      sobrenome: "Souza",
    });
    expect(personNameFields({ nome: null, sobrenome: "Souza" })).toEqual({
      nome: "",
      sobrenome: "Souza",
    });
    expect(personNameFields({ nome: null, sobrenome: null })).toEqual({
      nome: "",
      sobrenome: "",
    });
  });
});

describe("telefone, e-mail e senha", () => {
  it("guarda só os 11 primeiros dígitos e formata o celular", () => {
    expect(phoneDigits("(64) 99999-8888 extra")).toBe("64999998888");
    expect(phoneDigits("")).toBe("");
    expect(formatPhoneBR("")).toBe("");
    expect(formatPhoneBR("64")).toBe("(64");
    expect(formatPhoneBR("649999")).toBe("(64) 9999");
    expect(formatPhoneBR("6433334444")).toBe("(64) 3333-4444");
    expect(formatPhoneBR("64999998888")).toBe("(64) 99999-8888");
    expect(whatsAppDigits("55999998888")).toBe("5555999998888");
    expect(whatsAppDigits("64999998888")).toBe("5564999998888");
    expect(whatsAppDigits("5555999998888")).toBe("5555999998888");
  });

  it("aceita telefone com 10 ou 11 dígitos", () => {
    expect(isValidPhone("(64) 3333-4444")).toBe(true);
    expect(isValidPhone("(64) 99999-8888")).toBe(true);
    expect(isValidPhone("9999")).toBe(false);
  });

  it("valida e-mail simples e senha mínima", () => {
    expect(isValidEmail("produtor@uaishop.com.br")).toBe(true);
    expect(isValidEmail("sem-arroba")).toBe(false);
    expect(isValidEmail("a@b")).toBe(false);
    expect(isValidEmail("a@b.c")).toBe(true);
    expect(isValidPassword("12345")).toBe(false);
    expect(isValidPassword("123456")).toBe(false);
    expect(isValidPassword("12345678")).toBe(false);
    expect(isValidPassword("abcdefgh")).toBe(false);
    expect(isValidPassword("senha123")).toBe(true);
    expect(isValidPassword("")).toBe(false);
    expect(MIN_PASSWORD_LENGTH).toBe(8);
  });
});
