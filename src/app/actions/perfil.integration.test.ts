import { stat, unlink } from "fs/promises";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { loginAction } from "@/app/actions/auth";
import { deactivateAccount, updateProfile } from "@/app/actions/user";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { resolveUploadCandidates, saveUploadBuffer } from "@/lib/storage";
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
  senha_atual: "senha123",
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
    const { senha_atual: senhaAtual, ...semSenha } = perfil;
    void senhaAtual;
    expect(await updateProfile(form(semSenha))).toEqual({
      error: "Informe a senha atual para alterar telefone ou documento.",
    });
    expect(await updateProfile(form({ ...perfil, senha_atual: "outra-senha" }))).toEqual({
      error: "A senha atual não confere.",
    });
    const outro = await createUser({ email: "doc-perfil@teste.uaishop.local" });
    await prisma.user.update({
      where: { id: outro.id },
      data: { cpf: "11144477735" },
    });
    expect(await updateProfile(form({ ...perfil, cpf_cnpj: "111.444.777-35" }))).toEqual({
      error: "Este CPF ou CNPJ já está cadastrado em outra conta.",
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
    expect(await deactivateAccount(new FormData())).toEqual({
      error: "Entre na sua conta para continuar.",
    });

    const admin = await createUser({
      admin: true,
      email: "admin-perfil@teste.uaishop.local",
    });
    await signIn(admin);
    expect(await deactivateAccount(new FormData())).toEqual({
      error: "Contas administrativas não podem ser desativadas por aqui.",
    });
    expect((await prisma.user.findUniqueOrThrow({ where: { id: admin.id } })).is_active).toBe(true);

    clearHttpMocks();
    const pessoa = await createUser({ email: "desativa-perfil@teste.uaishop.local" });
    await signIn(pessoa);
    const cidade = await prisma.cidade.findUniqueOrThrow({
      where: { nome_estado_uf: { nome: "Rio Verde", estado_uf: "GO" } },
    });
    const tipo = await prisma.tipoServico.findUniqueOrThrow({ where: { nome: "Plantio" } });
    const pais = await prisma.pais.findUniqueOrThrow({ where: { nome: "Brasil" } });
    const marca = await prisma.brand.create({ data: { nome: `IT perfil ${pessoa.id}` } });
    const modelo = await prisma.model.create({
      data: {
        brand_id: marca.id,
        pais_id: pais.id,
        nome: `IT perfil ${pessoa.id}`,
        ano: 2020,
        potencia: 80,
        tracao: "4x4",
        transmissao: "Mecânica",
        combustivel: "Diesel",
      },
    });
    const anuncio = await prisma.tractor.create({
      data: {
        user_id: pessoa.id,
        model_id: modelo.id,
        cidade_id: cidade.id,
        tipo_servico_id: tipo.id,
        titulo: "IT perfil desativa",
        preco: 1000,
        horas_uso: 1,
        ano_fabricacao: 2020,
        descricao: "teste",
      },
    });
    expect(await deactivateAccount(new FormData())).toEqual({
      error: "Informe a senha atual para desativar a conta.",
    });
    expect(await deactivateAccount(form({ senha_atual: "outra-senha" }))).toEqual({
      error: "A senha atual não confere.",
    });
    const foto = await saveUploadBuffer(
      Buffer.from([137, 80, 78, 71, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1]),
      `${pessoa.id}-perfil.png`
    );
    await prisma.user.update({ where: { id: pessoa.id }, data: { foto_perfil: foto } });
    expect(await deactivateAccount(form({ senha_atual: "senha123" }))).toEqual({ success: true });
    const conta = await prisma.user.findUniqueOrThrow({ where: { id: pessoa.id } });
    expect(conta.is_active).toBe(false);
    expect(conta.foto_perfil).toBeNull();
    const arquivo = resolveUploadCandidates(foto)[0];
    await expect(stat(arquivo)).rejects.toBeTruthy();
    expect((await prisma.tractor.findUniqueOrThrow({ where: { id: anuncio.id } })).is_active).toBe(false);
    expect(await getSession()).toBeNull();

    expect(await loginAction(form({ email: pessoa.email, senha: "senha123" }))).toEqual({
      error: "E-mail ou senha incorretos.",
    });
  });
});
