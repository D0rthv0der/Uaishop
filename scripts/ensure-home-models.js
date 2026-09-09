const { PrismaClient } = require("@prisma/client");
const catalog = require("./home-models-catalog");

const prisma = new PrismaClient();

async function upsertPais(nome) {
  return prisma.pais.upsert({
    where: { nome },
    update: {},
    create: { nome },
  });
}

async function main() {
  const paisNames = new Set();
  for (const brand of catalog) {
    for (const nome of brand.paises) paisNames.add(nome);
    for (const model of brand.models) paisNames.add(model.pais);
  }

  const paisByName = {};
  for (const nome of paisNames) {
    paisByName[nome] = await upsertPais(nome);
  }

  let created = 0;
  let skipped = 0;

  for (const item of catalog) {
    const brand = await prisma.brand.upsert({
      where: { nome: item.nome },
      update: { is_active: true },
      create: { nome: item.nome },
    });

    await prisma.brandPais.deleteMany({ where: { brand_id: brand.id } });
    await prisma.brandPais.createMany({
      data: item.paises.map((nome) => ({
        brand_id: brand.id,
        pais_id: paisByName[nome].id,
      })),
    });

    for (const model of item.models) {
      const existing = await prisma.model.findUnique({
        where: { brand_id_nome: { brand_id: brand.id, nome: model.nome } },
      });
      if (existing) {
        skipped += 1;
        continue;
      }
      await prisma.model.create({
        data: {
          nome: model.nome,
          ano: model.ano,
          potencia: model.potencia,
          tracao: model.tracao,
          transmissao: model.transmissao,
          combustivel: model.combustivel,
          brand_id: brand.id,
          pais_id: paisByName[model.pais].id,
        },
      });
      created += 1;
    }
  }

  const byBrand = await prisma.model.groupBy({
    by: ["brand_id"],
    _count: { id: true },
  });
  const brands = await prisma.brand.findMany({ select: { id: true, nome: true } });
  const countByName = Object.fromEntries(
    brands.map((brand) => [
      brand.nome,
      byBrand.find((row) => row.brand_id === brand.id)?._count.id ?? 0,
    ])
  );

  console.log(JSON.stringify({ created, skipped, total: created + skipped, countByName }, null, 2));
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
