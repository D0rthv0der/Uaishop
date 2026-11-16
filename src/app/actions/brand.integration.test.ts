import { access, unlink } from "fs/promises";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createBrand, deleteBrand, toggleBrandStatus, updateBrand } from "@/app/actions/brand";
import { prisma } from "@/lib/prisma";
import { clearHttpMocks, signInAs } from "@/test/next-mocks";
import { resolveUploadCandidates } from "@/lib/storage";
import { cleanupTestData, createUser, ensureBasics, signIn } from "@/test/db";

function form(fields: Record<string, string>, file?: File) {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  if (file) data.set("logo", file);
  return data;
}

describe("marcas", () => {
  beforeAll(ensureBasics);
  beforeEach(async () => {
    clearHttpMocks();
    await cleanupTestData();
  });
  afterAll(cleanupTestData);

  it("recusa visitante e usuário comum", async () => {
    expect(await createBrand(form({ nome: "IT Visitante" }))).toEqual({ error: "Acesso negado." });

    const user = await createUser();
    await signIn(user);
    expect(await createBrand(form({ nome: "IT Comum" }))).toEqual({ error: "Acesso negado." });
  });

  it("exige o nome da marca", async () => {
    const admin = await createUser({ admin: true });
    await signIn(admin);
    expect(await createBrand(form({ nome: "" }))).toEqual({
      error: "O nome da marca é obrigatório.",
    });
  });

  it("cadastra, impede nome repetido e atualiza", async () => {
    const admin = await createUser({ admin: true });
    await signIn(admin);

    expect(await createBrand(form({ nome: "IT Valtra" }))).toEqual({ success: true });
    expect(await createBrand(form({ nome: "IT Valtra" }))).toEqual({
      error: "Esta marca já está cadastrada.",
    });

    const marca = await prisma.brand.findUniqueOrThrow({ where: { nome: "IT Valtra" } });
    expect(await updateBrand(marca.id, form({ nome: "IT Valtra Nova" }))).toEqual({ success: true });
    expect(await prisma.brand.findUnique({ where: { nome: "IT Valtra Nova" } })).toBeTruthy();

    await createBrand(form({ nome: "IT Outra" }));
    const outra = await prisma.brand.findUniqueOrThrow({ where: { nome: "IT Outra" } });
    expect(await updateBrand(outra.id, form({ nome: "IT Valtra Nova" }))).toEqual({
      error: "Já existe outra marca cadastrada com este nome.",
    });
  });

  it("recusa imagem grande ou de tipo inválido", async () => {
    const admin = await createUser({ admin: true });
    await signIn(admin);

    const grande = new File([new Uint8Array(1)], "logo.png", { type: "image/png" });
    Object.defineProperty(grande, "size", { value: 2 * 1024 * 1024 + 1 });
    expect(await createBrand(form({ nome: "IT Grande" }, grande))).toEqual({
      error: "A imagem deve ter no máximo 2 MB.",
    });

    const svg = new File([new Uint8Array([1, 2, 3])], "logo.svg", { type: "image/svg+xml" });
    expect(await createBrand(form({ nome: "IT Svg" }, svg))).toEqual({
      error: "Envie a imagem em JPG, PNG, WEBP ou GIF.",
    });
  });

  it("grava a imagem, desativa e exclui a marca", async () => {
    const admin = await createUser({ admin: true });
    await signIn(admin);
    const png = new File([Uint8Array.from([137, 80, 78, 71])], "logo.png", { type: "image/png" });
    expect(await createBrand(form({ nome: "IT Com Logo" }, png))).toEqual({ success: true });

    const marca = await prisma.brand.findUniqueOrThrow({ where: { nome: "IT Com Logo" } });
    expect(marca.logo_url).toMatch(/^\/uploads\/marcas\//);

    await toggleBrandStatus(marca.id, true);
    expect((await prisma.brand.findUniqueOrThrow({ where: { id: marca.id } })).is_active).toBe(false);

    expect(await deleteBrand(marca.id)).toEqual({ success: true });
    expect(await prisma.brand.findUnique({ where: { id: marca.id } })).toBeNull();
  });

  it("exige o nome na edição e apaga a imagem antiga ao trocar", async () => {
    const admin = await createUser({ admin: true });
    await signIn(admin);
    const primeira = new File([Uint8Array.from([137, 80, 78, 71, 1])], "logo.png", { type: "image/png" });
    expect(await createBrand(form({ nome: "IT Logo Troca" }, primeira))).toEqual({ success: true });
    const marca = await prisma.brand.findUniqueOrThrow({ where: { nome: "IT Logo Troca" } });
    expect(await updateBrand(marca.id, form({ nome: "" }))).toEqual({
      error: "O nome da marca é obrigatório.",
    });

    const antiga = marca.logo_url ?? "";
    const caminhoAntigo = resolveUploadCandidates(antiga)[0];
    await access(caminhoAntigo);

    const nova = new File([Uint8Array.from([137, 80, 78, 71, 2])], "nova.png", { type: "image/png" });
    expect(await updateBrand(marca.id, form({ nome: "IT Logo Troca" }, nova))).toEqual({ success: true });
    const atualizada = await prisma.brand.findUniqueOrThrow({ where: { id: marca.id } });
    expect(atualizada.logo_url).toMatch(/^\/uploads\/marcas\//);
    expect(atualizada.logo_url).not.toBe(antiga);
    await expect(access(caminhoAntigo)).rejects.toThrow();

    for (const caminho of resolveUploadCandidates(atualizada.logo_url ?? "")) {
      await unlink(caminho).catch(() => undefined);
    }
  });

  it("não exclui marca que tem modelo e recusa quem não é admin", async () => {
    const admin = await createUser({ admin: true });
    await signIn(admin);
    await createBrand(form({ nome: "IT Com Modelo" }));
    const marca = await prisma.brand.findUniqueOrThrow({ where: { nome: "IT Com Modelo" } });
    const pais = await prisma.pais.findUniqueOrThrow({ where: { nome: "Brasil" } });
    await prisma.model.create({
      data: {
        brand_id: marca.id,
        pais_id: pais.id,
        nome: "IT BM125",
        ano: 2020,
        potencia: 125,
        tracao: "4x4",
        transmissao: "Mecânica",
        combustivel: "Diesel",
      },
    });

    expect(await deleteBrand(marca.id)).toEqual({
      error: "Não é possível excluir esta marca pois ela possui modelos ou anúncios vinculados.",
    });

    clearHttpMocks();
    await signInAs({ id: "ninguem", email: "x@teste.uaishop.local", nome: "X", isAdmin: false });
    expect(await toggleBrandStatus(marca.id, true)).toEqual({ error: "Acesso negado." });
  });
});
