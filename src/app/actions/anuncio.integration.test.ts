import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { toggleFavorite, acknowledgePriceDrop } from "@/app/actions/favorite";
import { createTractor, toggleTractorActive, updateTractor } from "@/app/actions/tractor";
import { publicListingWhere } from "@/lib/catalogQuery";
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

  it("não coloca na vitrine o anúncio de uma conta desativada", async () => {
    const dono = await createUser({ active: false });
    const tractor = await anuncioDo(dono.id);
    expect(await prisma.tractor.count({ where: { id: tractor.id, ...publicListingWhere } })).toBe(0);

    const leitor = await createUser();
    await signIn(leitor);
    expect(await toggleFavorite(tractor.id)).toEqual({
      error: "Este anúncio não está disponível para salvar.",
    });
    expect(await prisma.favorite.count({ where: { tractor_id: tractor.id } })).toBe(0);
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

  it("tira da vitrine o anúncio de marca ou modelo desativado", async () => {
    const dono = await createUser();
    const tractor = await anuncioDo(dono.id);
    expect(await prisma.tractor.count({ where: { id: tractor.id, ...publicListingWhere } })).toBe(1);

    await prisma.model.update({ where: { id: tractor.model_id }, data: { is_active: false } });
    expect(await prisma.tractor.count({ where: { id: tractor.id, ...publicListingWhere } })).toBe(0);

    await prisma.model.update({ where: { id: tractor.model_id }, data: { is_active: true } });
    const modelo = await prisma.model.findUniqueOrThrow({
      where: { id: tractor.model_id },
      select: { brand_id: true },
    });
    await prisma.brand.update({ where: { id: modelo.brand_id }, data: { is_active: false } });
    expect(await prisma.tractor.count({ where: { id: tractor.id, ...publicListingWhere } })).toBe(0);
  });

  it("não republica anúncio de marca ou modelo desativado", async () => {
    const dono = await createUser();
    const tractor = await anuncioDo(dono.id);
    await prisma.model.update({
      where: { id: tractor.model_id },
      data: { is_active: false },
    });
    await signIn(dono);

    expect(await toggleTractorActive(tractor.id)).toEqual({ success: true, is_active: false });
    expect(await toggleTractorActive(tractor.id)).toEqual({
      error: "Este anúncio usa uma marca ou um modelo desativado.",
    });
    expect((await prisma.tractor.findUniqueOrThrow({ where: { id: tractor.id } })).is_active).toBe(
      false
    );
  });

  it("só republica o mesmo modelo quando ano ou horas são diferentes", async () => {
    const dono = await createUser();
    const ativo = await anuncioDo(dono.id);
    await prisma.tractor.update({
      where: { id: ativo.id },
      data: { ano_fabricacao: 2019, horas_uso: 100 },
    });
    const pausado = await prisma.tractor.create({
      data: {
        user_id: dono.id,
        model_id: ativo.model_id,
        cidade_id: ativo.cidade_id,
        tipo_servico_id: ativo.tipo_servico_id,
        titulo: "Segundo do mesmo modelo",
        preco: 90000,
        horas_uso: 100,
        ano_fabricacao: 2019,
        descricao: "Pausado",
        is_active: false,
      },
    });
    const outro = await createUser();
    const doOutro = await prisma.tractor.create({
      data: {
        user_id: outro.id,
        model_id: ativo.model_id,
        cidade_id: ativo.cidade_id,
        tipo_servico_id: ativo.tipo_servico_id,
        titulo: "Mesmo modelo, outra pessoa",
        preco: 90000,
        horas_uso: 100,
        ano_fabricacao: 2019,
        descricao: "Outro dono",
      },
    });

    await signIn(dono);
    expect(await toggleTractorActive(pausado.id)).toEqual({
      error:
        "Você já tem um anúncio ativo deste modelo com o mesmo ano e as mesmas horas de uso. Altere essas especificações para publicar outro.",
    });
    expect((await prisma.tractor.findUniqueOrThrow({ where: { id: pausado.id } })).is_active).toBe(
      false
    );
    expect((await prisma.tractor.findUniqueOrThrow({ where: { id: doOutro.id } })).is_active).toBe(
      true
    );

    await prisma.tractor.update({ where: { id: pausado.id }, data: { horas_uso: 250 } });
    expect(await toggleTractorActive(pausado.id)).toEqual({ success: true, is_active: true });
  });

  it("recusa publicar o mesmo modelo com as mesmas especificações", async () => {
    const dono = await createUser();
    const ativo = await anuncioDo(dono.id);
    await prisma.tractor.update({
      where: { id: ativo.id },
      data: { ano_fabricacao: 2019, horas_uso: 10 },
    });
    await signIn(dono);
    const data = new FormData();
    data.set("titulo", "Outro anúncio");
    data.set("preco", "100000");
    data.set("model_id", ativo.model_id);
    data.set("horas_uso", "10");
    data.set("ano_fabricacao", "2019");
    data.set("descricao", "Segundo anúncio do mesmo modelo");
    data.set("tipo_servico_id", ativo.tipo_servico_id);
    data.set("cidade", "Rio Verde");
    data.set("estado_uf", "GO");
    data.set("aceite_termos", "on");

    expect(await createTractor(data)).toEqual({
      error:
        "Você já tem um anúncio ativo deste modelo com o mesmo ano e as mesmas horas de uso. Altere essas especificações para publicar outro.",
    });

    data.set("ano_fabricacao", "2018");
    expect(await createTractor(data)).toEqual({
      error: "É obrigatório enviar no mínimo 2 fotos do trator.",
    });
  });

  it("não deixa a edição igualar ano e horas de outro anúncio ativo do mesmo modelo", async () => {
    const dono = await createUser();
    const ativo = await anuncioDo(dono.id);
    await prisma.tractor.update({
      where: { id: ativo.id },
      data: { ano_fabricacao: 2018, horas_uso: 400 },
    });
    const segundo = await prisma.tractor.create({
      data: {
        user_id: dono.id,
        model_id: ativo.model_id,
        cidade_id: ativo.cidade_id,
        tipo_servico_id: ativo.tipo_servico_id,
        titulo: "Outro do mesmo modelo",
        preco: 90000,
        horas_uso: 900,
        ano_fabricacao: 2016,
        descricao: "Especificações diferentes",
      },
    });
    await signIn(dono);
    const data = new FormData();
    data.set("id", segundo.id);
    data.set("titulo", "Outro do mesmo modelo");
    data.set("preco", "90000");
    data.set("model_id", ativo.model_id);
    data.set("horas_uso", "400");
    data.set("ano_fabricacao", "2018");
    data.set("descricao", "Agora igual ao primeiro");
    data.set("tipo_servico_id", ativo.tipo_servico_id);
    data.set("cidade", "Rio Verde");
    data.set("estado_uf", "GO");

    expect(await updateTractor(data)).toEqual({
      error:
        "Você já tem um anúncio ativo deste modelo com o mesmo ano e as mesmas horas de uso. Altere essas especificações para publicar outro.",
    });
  });
});
