import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { toggleFavorite, acknowledgePriceDrop } from "@/app/actions/favorite";
import { toggleTractorActive } from "@/app/actions/tractor";
import { prisma } from "@/lib/prisma";
import { clearHttpMocks } from "@/test/next-mocks";
import { cleanupTestData, createUser, ensureBasics, signIn } from "@/test/db";

describe("anúncio e favorito", () => {
  beforeEach(async () => {
    clearHttpMocks();
    await ensureBasics();
    await cleanupTestData();
  });
  afterAll(cleanupTestData);

  async function anuncioDo(userId: string) {
    const pais = await prisma.pais.findUniqueOrThrow({ where: { nome: "Brasil" } });
    const marca = await prisma.brand.create({ data: { nome: `IT Marca ${userId.slice(0, 6)}` } });
    const modelo = await prisma.model.create({
      data: {
        brand_id: marca.id,
        pais_id: pais.id,
        nome: "IT Modelo",
        ano: 2020,
        potencia: 100,
        tracao: "4x4",
        transmissao: "Mecânica",
        combustivel: "Diesel",
      },
    });
    const cidade = await prisma.cidade.findUniqueOrThrow({
      where: { nome_estado_uf: { nome: "Rio Verde", estado_uf: "GO" } },
    });
    const servico = await prisma.tipoServico.findUniqueOrThrow({ where: { nome: "Plantio" } });
    return prisma.tractor.create({
      data: {
        user_id: userId,
        model_id: modelo.id,
        cidade_id: cidade.id,
        tipo_servico_id: servico.id,
        titulo: "IT trator",
        preco: 150000,
        horas_uso: 800,
        descricao: "Teste",
      },
    });
  }

  it("pede login para favoritar e alterna o favorito", async () => {
    const dono = await createUser();
    const tractor = await anuncioDo(dono.id);
    expect(await toggleFavorite(tractor.id)).toEqual({
      error: "Entre na sua conta para salvar este trator.",
    });

    const leitor = await createUser();
    await signIn(leitor);
    expect(await toggleFavorite(tractor.id)).toEqual({ success: true });
    expect(
      await prisma.favorite.findUnique({
        where: { user_id_tractor_id: { user_id: leitor.id, tractor_id: tractor.id } },
      })
    ).toMatchObject({ preco_no_momento: 150000 });

    expect(await toggleFavorite(tractor.id)).toEqual({ success: true });
    expect(await prisma.favorite.count({ where: { user_id: leitor.id } })).toBe(0);
  });

  it("pede login para registrar a queda de preço", async () => {
    expect(await acknowledgePriceDrop("ausente")).toEqual({
      error: "Entre na sua conta para continuar.",
    });
  });

  it("atualiza o preço visto e não mexe no favorito de outra pessoa", async () => {
    const dono = await createUser();
    const tractor = await anuncioDo(dono.id);
    const leitor = await createUser();
    const favorito = await prisma.favorite.create({
      data: { user_id: leitor.id, tractor_id: tractor.id, preco_no_momento: 150000 },
    });
    await prisma.tractor.update({ where: { id: tractor.id }, data: { preco: 120000 } });

    await signIn(leitor);
    expect(await acknowledgePriceDrop(favorito.id)).toEqual({ success: true });
    expect((await prisma.favorite.findUniqueOrThrow({ where: { id: favorito.id } })).preco_no_momento).toBe(
      120000
    );

    clearHttpMocks();
    const outro = await createUser();
    await signIn(outro);
    expect(await acknowledgePriceDrop(favorito.id)).toEqual({
      error: "Favorito não encontrado.",
    });
  });

  it("só o dono ativa e desativa o anúncio", async () => {
    const dono = await createUser();
    const tractor = await anuncioDo(dono.id);

    expect(await toggleTractorActive(tractor.id)).toEqual({
      error: "Entre na sua conta para continuar.",
    });

    const outro = await createUser();
    await signIn(outro);
    expect(await toggleTractorActive(tractor.id)).toEqual({
      error: "Anúncio não encontrado ou sem permissão.",
    });

    clearHttpMocks();
    await signIn(dono);
    expect(await toggleTractorActive(tractor.id)).toEqual({ success: true, is_active: false });
    expect(await toggleTractorActive(tractor.id)).toEqual({ success: true, is_active: true });
  });
});
