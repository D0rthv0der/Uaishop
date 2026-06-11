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
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
