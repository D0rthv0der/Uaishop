const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

const NAMES = [
  "John Deere",
  "Mahindra",
  "Case IH",
  "New Holland",
  "Massey Ferguson",
  "Valtra",
  "Kubota",
  "Fendt",
  "Claas",
  "Deutz-Fahr",
];

async function main() {
  for (const nome of NAMES) {
    await prisma.brand.upsert({
      where: { nome },
      update: { is_active: true },
      create: { nome },
    });
  }

  const marcas = await prisma.brand.findMany({
    select: { nome: true, is_active: true },
    orderBy: { nome: "asc" },
  });
  console.log(JSON.stringify(marcas, null, 2));
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
