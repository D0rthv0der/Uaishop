import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { loginAction, registerAction } from "@/app/actions/auth";
import { passwordMatches } from "@/lib/passwordPepper";
import { prisma } from "@/lib/prisma";
import { clearHttpMocks } from "@/test/next-mocks";
import { cleanupTestData, createUser, ensureBasics } from "@/test/db";

function form(fields: Record<string, string>) {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  return data;
}

const cadastro = {
  nome: "pedro",
  sobrenome: "ferreira",
  email: "novo@teste.uaishop.local",
  telefone: "64999998888",
  cpf_cnpj: "111.444.777-35",
  senha: "senha123",
  confirmacao: "senha123",
};

describe("cadastro e login", () => {
  beforeEach(async () => {
    clearHttpMocks();
    await ensureBasics();
    await cleanupTestData();
  });
  afterAll(cleanupTestData);

  it("recusa cadastro incompleto, e-mail inválido, senha diferente ou curta", async () => {
    expect(await registerAction(form({ ...cadastro, nome: "", sobrenome: "" }))).toEqual({
      error: "Informe o nome e o sobrenome.",
    });
    expect(await registerAction(form({ ...cadastro, email: "sem-arroba" }))).toEqual({
      error: "Formato de e-mail inválido.",
    });
    expect(await registerAction(form({ ...cadastro, confirmacao: "outra1" }))).toEqual({
      error: "As senhas não coincidem.",
    });
    expect(await registerAction(form({ ...cadastro, senha: "12345", confirmacao: "12345" }))).toEqual({
      error: "A senha deve ter pelo menos 8 caracteres.",
    });
  });

  it("cria a conta, entra e impede o mesmo e-mail", async () => {
    await expect(registerAction(form(cadastro))).rejects.toThrow("REDIRECT:/");
    const user = await prisma.user.findUniqueOrThrow({
      where: { email: "novo@teste.uaishop.local" },
    });
    expect(user.nome).toBe("Pedro");
    expect(user.sobrenome).toBe("Ferreira");
    expect(user.cpf).toBe("11144477735");
    expect(await passwordMatches("senha123", user.senha_hash)).toBe("atual");

    clearHttpMocks();
    expect(await registerAction(form(cadastro))).toEqual({
      error: "Não foi possível criar a conta. Se você já tem cadastro, entre ou recupere a senha.",
    });

    clearHttpMocks();
    await expect(
      loginAction(form({ email: "novo@teste.uaishop.local", senha: "senha123" }))
    ).rejects.toThrow("REDIRECT:/");
  });

  it("manda o administrador para marcas e recusa senha errada ou conta inativa", async () => {
    const admin = await createUser({
      admin: true,
      email: "admin@teste.uaishop.local",
    });
    await expect(
      loginAction(form({ email: admin.email, senha: "senha123" }))
    ).rejects.toThrow("REDIRECT:/admin/marcas");
    const adminAtualizado = await prisma.user.findUniqueOrThrow({ where: { id: admin.id } });
    expect(await passwordMatches("senha123", adminAtualizado.senha_hash)).toBe("atual");

    clearHttpMocks();
    expect(await loginAction(form({ email: admin.email, senha: "errada1" }))).toEqual({
      error: "E-mail ou senha incorretos.",
    });

    const inativo = await createUser({
      active: false,
      email: "inativo@teste.uaishop.local",
    });
    expect(await loginAction(form({ email: inativo.email, senha: "senha123" }))).toEqual({
      error: "Sua conta está desativada.",
    });
  });

  it("bloqueia o e-mail depois de cinco senhas erradas", async () => {
    const user = await createUser({ email: "bloqueio@teste.uaishop.local" });
    for (let i = 0; i < 5; i += 1) {
      clearHttpMocks();
      expect(await loginAction(form({ email: user.email, senha: "errada1" }))).toEqual({
        error: "E-mail ou senha incorretos.",
      });
    }
    clearHttpMocks();
    const bloqueado = await loginAction(form({ email: user.email, senha: "senha123" }));
    expect(bloqueado.error).toContain("Muitas tentativas");
  });
});
