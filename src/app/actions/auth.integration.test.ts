import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { loginAction, logoutAction, registerAction } from "@/app/actions/auth";
import { encrypt, getSession } from "@/lib/auth";
import { passwordMatches } from "@/lib/passwordPepper";
import { prisma } from "@/lib/prisma";
import { clearHttpMocks, setMockHeader } from "@/test/next-mocks";
import { cookies } from "next/headers";
import { cleanupTestData, createUser, ensureBasics, signIn } from "@/test/db";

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
  termos: "on",
};

describe.sequential("cadastro e login", () => {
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
    expect(await registerAction(form({ ...cadastro, termos: "" }))).toEqual({
      error: "Aceite os termos de uso e a política de privacidade para criar a conta.",
    });
  });

  it("cria a conta, entra e impede o mesmo e-mail", async () => {
    expect(await registerAction(form(cadastro))).toEqual({ ok: true, next: "/" });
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
    expect(await loginAction(form({ email: "novo@teste.uaishop.local", senha: "senha123" }))).toEqual({
      ok: true,
      next: "/",
    });
  });

  it("manda o administrador para marcas e recusa senha errada ou conta inativa", async () => {
    const admin = await createUser({
      admin: true,
      email: "admin@teste.uaishop.local",
    });
    expect(await loginAction(form({ email: admin.email, senha: "senha123" }))).toEqual({
      ok: true,
      next: "/admin/marcas",
    });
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
      error: "E-mail ou senha incorretos.",
    });
  });

  it("grava o e-mail em minúsculas e encerra a sessão anterior", async () => {
    expect(await registerAction(form({ ...cadastro, email: "Novo@teste.uaishop.local" }))).toEqual({
      ok: true,
      next: "/",
    });
    const user = await prisma.user.findUniqueOrThrow({
      where: { email: "novo@teste.uaishop.local" },
    });
    expect(user.session_version).toBe(0);

    clearHttpMocks();
    expect(
      await registerAction(form({ ...cadastro, email: "NOVO@teste.uaishop.local", cpf_cnpj: "" }))
    ).toEqual({
      error: "Não foi possível criar a conta. Se você já tem cadastro, entre ou recupere a senha.",
    });
    clearHttpMocks();
    expect(
      await registerAction(
        form({ ...cadastro, email: "outro@teste.uaishop.local", cpf_cnpj: "111.444.777-35" })
      )
    ).toEqual({
      error: "Não foi possível criar a conta. Se você já tem cadastro, entre ou recupere a senha.",
    });

    const antigo = await encrypt({ userId: user.id, email: user.email, sv: 0 });
    clearHttpMocks();
    expect(await loginAction(form({ email: "NOVO@teste.uaishop.local", senha: "senha123" }))).toEqual({
      ok: true,
      next: "/",
    });
    expect((await prisma.user.findUniqueOrThrow({ where: { id: user.id } })).session_version).toBe(1);
    expect(await getSession()).toMatchObject({ userId: user.id });

    (await cookies()).set("session", antigo);
    expect(await getSession()).toBeNull();
  });

  it("encerra só a sessão do cookie atual", async () => {
    const user = await createUser({ email: "saida@teste.uaishop.local" });
    await signIn(user);
    await expect(logoutAction()).rejects.toThrow("REDIRECT:/auth/login");
    expect((await prisma.user.findUniqueOrThrow({ where: { id: user.id } })).session_version).toBe(1);
    expect((await cookies()).get("session")).toBeUndefined();

    await prisma.user.update({ where: { id: user.id }, data: { session_version: 2 } });
    const atual = await encrypt({ userId: user.id, email: user.email, sv: 2 });
    const antigo = await encrypt({ userId: user.id, email: user.email, sv: 1 });
    (await cookies()).set("session", antigo);
    await expect(logoutAction()).rejects.toThrow("REDIRECT:/auth/login");
    expect((await prisma.user.findUniqueOrThrow({ where: { id: user.id } })).session_version).toBe(2);

    (await cookies()).set("session", atual);
    expect(await getSession()).toMatchObject({ userId: user.id });
  });

  it("não aceita o cookie da sessão em outro navegador", async () => {
    const user = await createUser({ email: "navegador@teste.uaishop.local" });
    setMockHeader("user-agent", "NavegadorA");
    await signIn(user);
    expect(await getSession()).toMatchObject({ userId: user.id });
    setMockHeader("user-agent", "NavegadorB");
    expect(await getSession()).toBeNull();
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
