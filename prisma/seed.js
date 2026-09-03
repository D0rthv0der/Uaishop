const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcryptjs");

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding database...");

  // Create admin user
  const senha_hash = await bcrypt.hash("admin123", 10);
  const admin = await prisma.user.upsert({
    where: { email: "admin@uaishop.com.br" },
    update: {},
    create: {
      email: "admin@uaishop.com.br",
      nome: "Administrador",
      sobrenome: "UaiShop",
      telefone: "64999999999",
      senha_hash,
      is_admin: true,
    },
  });
  console.log("Created admin user:", admin.email);

  // Create brands
  const brandJD = await prisma.brand.upsert({
    where: { nome: "John Deere" },
    update: {},
    create: { nome: "John Deere", pais_origem: "EUA" },
  });

  const brandMF = await prisma.brand.upsert({
    where: { nome: "Massey Ferguson" },
    update: {},
    create: { nome: "Massey Ferguson", pais_origem: "EUA/Brasil" },
  });

  const brandValtra = await prisma.brand.upsert({
    where: { nome: "Valtra" },
    update: {},
    create: { nome: "Valtra", pais_origem: "Finlândia" },
  });
  console.log("Created brands");

  // Create models
  const model1 = await prisma.model.upsert({
    where: { brand_id_nome: { brand_id: brandJD.id, nome: "5075E" } },
    update: {},
    create: {
      brand_id: brandJD.id,
      nome: "5075E",
      ano: 2022,
      potencia: 75,
      tracao: "4x4",
      transmissao: "Sincronizada 9x3",
      pais_fabricacao: "Brasil",
      combustivel: "Diesel",
    },
  });

  const model2 = await prisma.model.upsert({
    where: { brand_id_nome: { brand_id: brandMF.id, nome: "4292" } },
    update: {},
    create: {
      brand_id: brandMF.id,
      nome: "4292",
      ano: 2020,
      potencia: 105,
      tracao: "4x4",
      transmissao: "Sincronizada 12x4",
      pais_fabricacao: "Brasil",
      combustivel: "Diesel",
    },
  });
  console.log("Created models");

  console.log("Database seeded successfully!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
