const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

async function main() {
  const updated = await prisma.$executeRaw`
    UPDATE "Tractor" t
    SET ano_fabricacao = m.ano
    FROM "Model" m
    WHERE t.model_id = m.id
      AND t.ano_fabricacao IS NULL
  `;
  console.log(JSON.stringify({ updated }));
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
