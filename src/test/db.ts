import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { signInAs } from "@/test/next-mocks";

const EMAIL_DOMAIN = "@teste.uaishop.local";

export async function assertTestDatabase() {
  const rows = await prisma.$queryRaw<{ current_database: string }[]>`
    SELECT current_database()
  `;
  if (rows[0]?.current_database !== "uaishop_test") {
    throw new Error("Recusando teste fora do banco uaishop_test.");
  }
}

export async function ensureBasics() {
  await assertTestDatabase();
  const pais = await prisma.pais.findUnique({ where: { nome: "Brasil" } });
  if (!pais) {
    await prisma.pais.create({ data: { nome: "Brasil" } }).catch(() => undefined);
  }
  await prisma.estado.upsert({
    where: { uf: "GO" },
    update: {},
    create: { uf: "GO", nome: "Goiás" },
  });
  await prisma.cidade.upsert({
    where: { nome_estado_uf: { nome: "Rio Verde", estado_uf: "GO" } },
    update: {},
    create: { nome: "Rio Verde", estado_uf: "GO" },
  });
  await prisma.tipoServico.upsert({
    where: { nome: "Plantio" },
    update: {},
    create: { nome: "Plantio" },
  });
}

export async function cleanupTestData() {
  await assertTestDatabase();
  await prisma.deviceSession
    .deleteMany({ where: { user: { email: { endsWith: EMAIL_DOMAIN } } } })
    .catch(() => undefined);
  await prisma.loginAttempt.deleteMany({
    where: { email: { endsWith: EMAIL_DOMAIN } },
  });
  await prisma.eventoSeguranca
    .deleteMany({ where: { email: { endsWith: EMAIL_DOMAIN } } })
    .catch(() => undefined);
  await prisma.tractor.deleteMany({
    where: {
      OR: [
        { user: { email: { endsWith: EMAIL_DOMAIN } } },
        { titulo: { startsWith: "IT " } },
        { model: { nome: { startsWith: "IT " } } },
        { model: { brand: { nome: { startsWith: "IT " } } } },
      ],
    },
  });
  await prisma.user.deleteMany({
    where: { email: { endsWith: EMAIL_DOMAIN } },
  });
  await prisma.model.deleteMany({
    where: {
      OR: [
        { nome: { startsWith: "IT " } },
        { brand: { nome: { startsWith: "IT " } } },
      ],
    },
  });
  await prisma.brand.deleteMany({
    where: { nome: { startsWith: "IT " } },
  });
}

export async function createUser(options?: { admin?: boolean; active?: boolean; email?: string }) {
  const email = options?.email ?? `user-${crypto.randomUUID()}${EMAIL_DOMAIN}`;
  const user = await prisma.user.create({
    data: {
      nome: "Pedro",
      sobrenome: "Teste",
      email,
      telefone: "64999998888",
      senha_hash: await bcrypt.hash("senha123", 4),
      is_admin: options?.admin ?? false,
      is_active: options?.active ?? true,
    },
  });
  return user;
}

export async function signIn(user: { id: string; email: string; nome: string; sobrenome: string; is_admin: boolean }) {
  await signInAs({
    id: user.id,
    email: user.email,
    nome: `${user.nome} ${user.sobrenome}`,
    isAdmin: user.is_admin,
  });
}

export async function brasilId() {
  const pais = await prisma.pais.findUniqueOrThrow({ where: { nome: "Brasil" } });
  return pais.id;
}
