import { unlink } from "fs/promises";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { loginAction } from "@/app/actions/auth";
import { deactivateAccount, updateProfile } from "@/app/actions/user";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { resolveUploadCandidates } from "@/lib/storage";
import { clearHttpMocks } from "@/test/next-mocks";
import { cleanupTestData, createUser, ensureBasics, signIn } from "@/test/db";

function form(fields: Record<string, string>, arquivo?: File) {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  if (arquivo) data.set("foto_perfil", arquivo);
  return data;
}

function foto(nome: string, marca: number) {
  const bytes = new Uint8Array(16);
  bytes[0] = 137;
  bytes[1] = 80;
  bytes[2] = 78;
  bytes[3] = 71;
  bytes[15] = marca;
  return new File([bytes], nome, { type: "image/png" });
}

const perfil = {
  nome: "ana",
  sobrenome: "silva",
  telefone: "64988886666",
  cpf_cnpj: "390.533.447-05",
};

describe("foto do perfil e desativar conta", () => {
  beforeEach(async () => {
    clearHttpMocks();
    await ensureBasics();
    await cleanupTestData();
  });

  afterAll(async () => {
    const contas = await prisma.user.findMany({
      where: { email: { endsWith: "@teste.uaishop.local" }, foto_perfil: { not: null } },
      select: { foto_perfil: true },
    });
    for (const conta of contas) {
      if (!conta.foto_perfil) continue;
      for (const caminho of resolveUploadCandidates(conta.foto_perfil)) {
        await unlink(caminho).catch(() => undefined);
      }
    }
    await cleanupTestData();
  });

  it("grava, troca e remove a foto do perfil", async () => {
    expect(await updateProfile(form(perfil, foto("rosto.png", 1)))).toEqual({
      error: "Entre na sua conta para continuar.",
    });

    const pessoa = await createUser({ email: "perfil-foto@teste.uaishop.local" });
    await signIn(pessoa);
    expect(await updateProfile(form({ ...perfil, nome: "", sobrenome: "" }))).toEqual({
      error: "Informe o nome e o sobrenome.",
    });
    expect(await updateProfile(form({ ...perfil, cpf_cnpj: "111.111.111-11" }))).toEqual({
      error: "CPF ou CNPJ inválido.",
    });
    expect(await updateProfile(form({ ...perfil, telefone: "123" }))).toEqual({
      error: "Telefone inválido. Digite o DDD e o número (10 ou 11 dígitos).",
    });

    expect(await updateProfile(form(perfil, foto("rosto.png", 1)))).toEqual({ success: true });
    const comFoto = await prisma.user.findUniqueOrThrow({ where: { id: pessoa.id } });
    expect(comFoto.nome).toBe("Ana");
    expect(comFoto.sobrenome).toBe("Silva");
    expect(comFoto.foto_perfil).toMatch(/^\/uploads\//);
    const primeira = comFoto.foto_perfil ?? "";

    expect(await updateProfile(form(perfil, foto("nova.png", 2)))).toEqual({ success: true });
    const trocada = await prisma.user.findUniqueOrThrow({ where: { id: pessoa.id } });
    expect(trocada.foto_perfil).toMatch(/^\/uploads\//);
    expect(trocada.foto_perfil).not.toBe(primeira);

    const remocao = form(perfil);
    remocao.set("remove_foto", "true");
    expect(await updateProfile(remocao)).toEqual({ success: true });
    expect((await prisma.user.findUniqueOrThrow({ where: { id: pessoa.id } })).foto_perfil).toBeNull();

    for (const url of [primeira, trocada.foto_perfil]) {
      if (!url) continue;
      for (const caminho of resolveUploadCandidates(url)) {
        await unlink(caminho).catch(() => undefined);
      }
    }
  });

  it("desativa a conta de quem usa o site e recusa a do administrador", async () => {
    expect(await deactivateAccount()).toEqual({
      error: "Entre na sua conta para continuar.",
    });

    const admin = await createUser({
      admin: true,
      email: "admin-perfil@teste.uaishop.local",
    });
    await signIn(admin);
    expect(await deactivateAccount()).toEqual({
      error: "Contas administrativas não podem ser desativadas por aqui.",
    });
    expect((await prisma.user.findUniqueOrThrow({ where: { id: admin.id } })).is_active).toBe(true);

    clearHttpMocks();
    const pessoa = await createUser({ email: "desativa-perfil@teste.uaishop.local" });
    await signIn(pessoa);
    expect(await deactivateAccount()).toEqual({ success: true });
    expect((await prisma.user.findUniqueOrThrow({ where: { id: pessoa.id } })).is_active).toBe(false);
    expect(await getSession()).toBeNull();

    expect(await loginAction(form({ email: pessoa.email, senha: "senha123" }))).toEqual({
      error: "Sua conta está desativada.",
    });
  });
});
