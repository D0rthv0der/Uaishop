const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcryptjs");

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding admin user...");

  const senha_hash = await bcrypt.hash("admin123", 10);
  const admin = await prisma.user.upsert({
    where: { email: "admin@uaishop.com.br" },
    update: { is_admin: true },
    create: {
      email: "admin@uaishop.com.br",
      nome: "Administrador UaiShop",
      telefone: "64999999999",
      senha_hash,
      is_admin: true,
    },
  });
  console.log("Created admin user:", admin.email);

  console.log("Seeding normal user...");
  const userHash = await bcrypt.hash("usuario123", 10);
  const user = await prisma.user.upsert({
    where: { email: "usuario@uaishop.com.br" },
    update: {
      senha_hash: userHash,
      is_admin: false,
      is_active: true,
      nome: "Yago Produtor",
      telefone: "64988887777",
    },
    create: {
      email: "usuario@uaishop.com.br",
      nome: "Yago Produtor",
      telefone: "64988887777",
      cpf_cnpj: "52998224725",
      senha_hash: userHash,
      is_admin: false,
    },
  });
  console.log("Created normal user:", user.email);

  console.log("Seeding brands and models...");

  const brandsData = [
    {
      nome: "Massey Ferguson",
      pais_origem: "EUA/Brasil",
      models: [
        { nome: "4707", ano: 2022, potencia: 75, tracao: "4x4", transmissao: "Mecânica", pais_fabricacao: "Brasil", combustivel: "Diesel" },
        { nome: "4709", ano: 2023, potencia: 95, tracao: "4x4", transmissao: "Sincronizada", pais_fabricacao: "Brasil", combustivel: "Diesel" },
      ]
    },
    {
      nome: "Valtra",
      pais_origem: "Finlândia/Brasil",
      models: [
        { nome: "T250", ano: 2021, potencia: 250, tracao: "4x4", transmissao: "CVT", pais_fabricacao: "Brasil", combustivel: "Diesel" },
        { nome: "A144", ano: 2023, potencia: 145, tracao: "4x4", transmissao: "PowerShift", pais_fabricacao: "Brasil", combustivel: "Diesel" },
      ]
    },
    {
      nome: "John Deere",
      pais_origem: "EUA",
      models: [
        { nome: "5080E", ano: 2022, potencia: 80, tracao: "4x4", transmissao: "Sincronizada", pais_fabricacao: "Brasil", combustivel: "Diesel" },
        { nome: "8R 410", ano: 2023, potencia: 410, tracao: "4x4", transmissao: "PowerShift", pais_fabricacao: "EUA", combustivel: "Diesel" },
      ]
    },
    {
      nome: "Case IH",
      pais_origem: "EUA",
      models: [
        { nome: "Magnum 340", ano: 2022, potencia: 340, tracao: "4x4", transmissao: "PowerDrive", pais_fabricacao: "Brasil", combustivel: "Diesel" },
        { nome: "Farmall 80", ano: 2021, potencia: 80, tracao: "4x4", transmissao: "Mecânica", pais_fabricacao: "Brasil", combustivel: "Diesel" },
      ]
    },
    {
      nome: "New Holland",
      pais_origem: "EUA/Itália",
      models: [
        { nome: "T7.205", ano: 2023, potencia: 205, tracao: "4x4", transmissao: "Semi-PowerShift", pais_fabricacao: "Brasil", combustivel: "Diesel" },
        { nome: "TL5.80", ano: 2022, potencia: 80, tracao: "4x4", transmissao: "Mecânica", pais_fabricacao: "Brasil", combustivel: "Diesel" },
      ]
    }
  ];

  for (const b of brandsData) {
    const brand = await prisma.brand.upsert({
      where: { nome: b.nome },
      update: {},
      create: {
        nome: b.nome,
        pais_origem: b.pais_origem,
      }
    });

    for (const m of b.models) {
      const existingModel = await prisma.model.findUnique({
        where: { brand_id_nome: { brand_id: brand.id, nome: m.nome } }
      });
      if (!existingModel) {
        await prisma.model.create({
          data: {
            ...m,
            brand_id: brand.id
          }
        });
      }
    }
  }

  console.log("Brands and models seeded successfully!");

  // Tratores de exemplo para o questionário de recomendações funcionar
  const demoUser = await prisma.user.findUnique({
    where: { email: "usuario@uaishop.com.br" },
  });
  const anyModel = await prisma.model.findMany({ take: 6, include: { brand: true } });

  if (demoUser && anyModel.length > 0) {
    const existing = await prisma.tractor.count({ where: { user_id: demoUser.id } });
    if (existing === 0) {
      console.log("Seeding sample tractors...");
      const samples = [
        { titulo: "Trator compacto para pequena propriedade", preco: 98000, horas_uso: 1200, cidade_estado: "Rio Verde - GO", descricao: "Ideal para hortifruti e propriedades menores.", tipo_servico: "Plantio", modelIndex: 0 },
        { titulo: "Trator médio versátil", preco: 185000, horas_uso: 2100, cidade_estado: "Jataí - GO", descricao: "Bom equilíbrio entre potência e consumo.", tipo_servico: "Preparo de Solo", modelIndex: 1 },
        { titulo: "Trator para grãos e alta demanda", preco: 420000, horas_uso: 980, cidade_estado: "Montividiu - GO", descricao: "Alta potência para operações de maior escala.", tipo_servico: "Colheita", modelIndex: 2 },
        { titulo: "Trator pecuário 4x4", preco: 145000, horas_uso: 1500, cidade_estado: "Mineiros - GO", descricao: "Excelente para pastagem e manejo.", tipo_servico: "Pecuária", modelIndex: 3 },
        { titulo: "Trator multipropósito", preco: 210000, horas_uso: 800, cidade_estado: "Rio Verde - GO", descricao: "Uso misto em fazendas médias.", tipo_servico: "Misto/Outros", modelIndex: 4 },
      ];

      for (const s of samples) {
        const model = anyModel[s.modelIndex % anyModel.length];
        await prisma.tractor.create({
          data: {
            user_id: demoUser.id,
            model_id: model.id,
            titulo: `${model.brand.nome} ${model.nome} — ${s.titulo}`,
            preco: s.preco,
            horas_uso: s.horas_uso,
            cidade_estado: s.cidade_estado,
            descricao: s.descricao,
            tipo_servico: s.tipo_servico,
            images: {
              create: [
                { image_url: "/window.svg" },
                { image_url: "/file.svg" },
              ],
            },
          },
        });
      }
      console.log("Sample tractors seeded.");
    }
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
