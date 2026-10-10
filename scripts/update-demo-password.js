const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcryptjs");
const crypto = require("crypto");

async function main() {
  const pepper = process.env.PASSWORD_PEPPER;
  const senha = process.env.USER_PASSWORD;
  if (!pepper || !senha || senha.length < 8) {
    throw new Error("Segredo ausente.");
  }
  const prisma = new PrismaClient();
  try {
    const seasoned = crypto.createHmac("sha256", pepper).update(senha).digest("hex");
    const senha_hash = await bcrypt.hash(seasoned, 10);
    const updated = await prisma.user.updateMany({
      where: { email: "usuario@uaishop.com.br" },
      data: { senha_hash, is_admin: false },
    });
    console.log(updated.count === 1 ? "ATUALIZADA" : "NAO_ENCONTRADO");
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.log("ERRO", error.code || error.message);
  process.exit(1);
});
