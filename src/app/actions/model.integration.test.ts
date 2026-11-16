import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createBrand } from "@/app/actions/brand";
import {
  createModel,
  deleteModel,
  getModelsByBrand,
  toggleModelStatus,
  updateModel,
} from "@/app/actions/model";
import { prisma } from "@/lib/prisma";
import { clearHttpMocks } from "@/test/next-mocks";
import { brasilId, cleanupTestData, createUser, ensureBasics, signIn } from "@/test/db";

function form(fields: Record<string, string>) {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  return data;
}

async function marca(nome: string) {
  await createBrand(form({ nome }));
  return prisma.brand.findUniqueOrThrow({ where: { nome } });
}

describe("modelos", () => {
  beforeAll(ensureBasics);
  beforeEach(async () => {
    clearHttpMocks();
    await cleanupTestData();
  });
  afterAll(cleanupTestData);

  it("recusa quem não é administrador e campos incompletos", async () => {
    expect(await createModel(form({ nome: "IT Vazio" }))).toEqual({ error: "Acesso negado." });

    const admin = await createUser({ admin: true });
    await signIn(admin);
    expect(await createModel(form({ nome: "IT Sem resto" }))).toEqual({
      error: "Preencha todos os campos obrigatórios corretamente.",
    });

    const valtra = await marca("IT Valtra Obrigatorio");
    const pais = await brasilId();
    const dados = {
      brand_id: valtra.id,
      pais_id: pais,
      nome: "IT Sem tracao",
      ano: "2020",
      potencia: "80",
      tracao: "4x4",
      transmissao: "Mecânica",
      combustivel: "Diesel",
    };
    expect(await createModel(form({ ...dados, tracao: "" }))).toEqual({
      error: "Preencha todos os campos obrigatórios corretamente.",
    });
    expect(await createModel(form({ ...dados, transmissao: "   " }))).toEqual({
      error: "Preencha todos os campos obrigatórios corretamente.",
    });
    expect(await createModel(form(dados))).toEqual({ success: true });
    const modelo = await prisma.model.findUniqueOrThrow({
      where: { brand_id_nome: { brand_id: valtra.id, nome: "IT Sem tracao" } },
    });
    expect(await updateModel(modelo.id, form({ ...dados, tracao: "livre" }))).toEqual({
      error: "Preencha todos os campos obrigatórios corretamente.",
    });
  });

  it("cadastra, impede repetido na mesma marca e aceita o mesmo nome em outra", async () => {
    const admin = await createUser({ admin: true });
    await signIn(admin);
    const valtra = await marca("IT Valtra");
    const massey = await marca("IT Massey");
    const pais = await brasilId();
    const dados = {
      brand_id: valtra.id,
      pais_id: pais,
      nome: "IT BM125",
      ano: "2020",
      potencia: "125",
      tracao: "4x4",
      transmissao: "Mecânica",
      combustivel: "Diesel",
    };

    expect(await createModel(form(dados))).toEqual({ success: true });
    expect(await createModel(form(dados))).toEqual({
      error: "Este modelo já está cadastrado para esta marca.",
    });
    expect(await createModel(form({ ...dados, brand_id: massey.id }))).toEqual({ success: true });
  });

  it("atualiza, desativa e lista só os ativos", async () => {
    const admin = await createUser({ admin: true });
    await signIn(admin);
    const valtra = await marca("IT Valtra Lista");
    const pais = await brasilId();
    await createModel(
      form({
        brand_id: valtra.id,
        pais_id: pais,
        nome: "IT A",
        ano: "2019",
        potencia: "90",
        tracao: "4x4",
        transmissao: "Mecânica",
        combustivel: "Diesel",
      })
    );
    const modelo = await prisma.model.findFirstOrThrow({ where: { nome: "IT A" } });
    expect(
      await updateModel(
        modelo.id,
        form({
          brand_id: valtra.id,
          pais_id: pais,
          nome: "IT A Novo",
          ano: "2021",
          potencia: "100",
          tracao: "4x2",
          transmissao: "PowerShift",
          combustivel: "Diesel",
        })
      )
    ).toEqual({ success: true });

    expect(await updateModel(modelo.id, form({ nome: "IT A Novo" }))).toEqual({
      error: "Preencha todos os campos obrigatórios corretamente.",
    });

    await createModel(
      form({
        brand_id: valtra.id,
        pais_id: pais,
        nome: "IT B",
        ano: "2019",
        potencia: "90",
        tracao: "4x4",
        transmissao: "Mecânica",
        combustivel: "Diesel",
      })
    );
    const outro = await prisma.model.findFirstOrThrow({ where: { nome: "IT B" } });
    expect(
      await updateModel(
        outro.id,
        form({
          brand_id: valtra.id,
          pais_id: pais,
          nome: "IT A Novo",
          ano: "2019",
          potencia: "90",
          tracao: "4x4",
          transmissao: "Mecânica",
          combustivel: "Diesel",
        })
      )
    ).toEqual({ error: "Este modelo já está cadastrado para esta marca." });

    await toggleModelStatus(modelo.id, true);
    await toggleModelStatus(outro.id, true);
    expect(await getModelsByBrand(valtra.id)).toEqual([]);
    expect((await prisma.model.findUniqueOrThrow({ where: { id: modelo.id } })).is_active).toBe(false);
  });

  it("exclui o modelo livre e bloqueia quando há anúncio", async () => {
    const admin = await createUser({ admin: true });
    await signIn(admin);
    const valtra = await marca("IT Valtra Anuncio");
    const pais = await brasilId();
    await createModel(
      form({
        brand_id: valtra.id,
        pais_id: pais,
        nome: "IT Livre",
        ano: "2018",
        potencia: "80",
        tracao: "4x4",
        transmissao: "Mecânica",
        combustivel: "Diesel",
      })
    );
    const livre = await prisma.model.findFirstOrThrow({ where: { nome: "IT Livre" } });
    expect(await deleteModel(livre.id)).toEqual({ success: true });

    await createModel(
      form({
        brand_id: valtra.id,
        pais_id: pais,
        nome: "IT Ocupado",
        ano: "2018",
        potencia: "80",
        tracao: "4x4",
        transmissao: "Mecânica",
        combustivel: "Diesel",
      })
    );
    const ocupado = await prisma.model.findFirstOrThrow({ where: { nome: "IT Ocupado" } });
    const cidade = await prisma.cidade.findUniqueOrThrow({
      where: { nome_estado_uf: { nome: "Rio Verde", estado_uf: "GO" } },
    });
    const servico = await prisma.tipoServico.findUniqueOrThrow({ where: { nome: "Plantio" } });
    await prisma.tractor.create({
      data: {
        user_id: admin.id,
        model_id: ocupado.id,
        cidade_id: cidade.id,
        tipo_servico_id: servico.id,
        titulo: "IT anúncio",
        preco: 100000,
        horas_uso: 500,
        descricao: "Teste",
      },
    });

    expect(await deleteModel(ocupado.id)).toEqual({
      error: "Não é possível excluir este modelo pois ele possui anúncios vinculados.",
    });
  });
});
