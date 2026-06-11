const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

async function deleteModels() {
  console.log("Deletando todos os tratores (anúncios) para evitar erros de restrição...");
  await prisma.tractor.deleteMany({});
  
  console.log("Deletando todos os modelos de tratores...");
  const result = await prisma.model.deleteMany({});
  
  console.log(`Sucesso! ${result.count} modelos foram deletados do banco de dados.`);
}

deleteModels()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
