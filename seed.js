const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcryptjs");
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");

function readEnvValue(name) {
  if (process.env[name]) return process.env[name];
  const file = path.join(__dirname, ".env");
  if (!fs.existsSync(file)) return "";
  for (const line of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
    const match = line.match(new RegExp("^" + name + "=(.*)$"));
    if (!match) continue;
    return match[1].trim().replace(/^["']|["']$/g, "");
  }
  return "";
}

function pepperFromEnvFile() {
  return readEnvValue("PASSWORD_PEPPER");
}

function requiredPassword(name) {
  const senha = readEnvValue(name);
  if (!senha || senha.length < 8) {
    throw new Error(name + " ausente.");
  }
  return senha;
}

async function hashPassword(senha) {
  const pepper = pepperFromEnvFile();
  if (!pepper) {
    throw new Error("PASSWORD_PEPPER ausente.");
  }
  const seasoned = crypto.createHmac("sha256", pepper).update(senha).digest("hex");
  return bcrypt.hash(seasoned, 10);
}

const prisma = new PrismaClient();

const ESTADOS_BR = [
  { uf: "AC", nome: "Acre" },
  { uf: "AL", nome: "Alagoas" },
  { uf: "AP", nome: "Amapá" },
  { uf: "AM", nome: "Amazonas" },
  { uf: "BA", nome: "Bahia" },
  { uf: "CE", nome: "Ceará" },
  { uf: "DF", nome: "Distrito Federal" },
  { uf: "ES", nome: "Espírito Santo" },
  { uf: "GO", nome: "Goiás" },
  { uf: "MA", nome: "Maranhão" },
  { uf: "MT", nome: "Mato Grosso" },
  { uf: "MS", nome: "Mato Grosso do Sul" },
  { uf: "MG", nome: "Minas Gerais" },
  { uf: "PA", nome: "Pará" },
  { uf: "PB", nome: "Paraíba" },
  { uf: "PR", nome: "Paraná" },
  { uf: "PE", nome: "Pernambuco" },
  { uf: "PI", nome: "Piauí" },
  { uf: "RJ", nome: "Rio de Janeiro" },
  { uf: "RN", nome: "Rio Grande do Norte" },
  { uf: "RS", nome: "Rio Grande do Sul" },
  { uf: "RO", nome: "Rondônia" },
  { uf: "RR", nome: "Roraima" },
  { uf: "SC", nome: "Santa Catarina" },
  { uf: "SP", nome: "São Paulo" },
  { uf: "SE", nome: "Sergipe" },
  { uf: "TO", nome: "Tocantins" },
];

const PAISES = ["Brasil", "EUA", "Finlândia", "Itália", "Alemanha", "Japão", "Argentina", "França", "Índia"];
const TIPOS_SERVICO = [
  "Preparo de Solo",
  "Plantio",
  "Misto/Outros",
  "Transporte",
  "Pecuária",
];

async function upsertPais(nome) {
  return prisma.pais.upsert({
    where: { nome },
    update: {},
    create: { nome },
  });
}

async function upsertCidade(nome, estado_uf) {
  return prisma.cidade.upsert({
    where: { nome_estado_uf: { nome, estado_uf } },
    update: {},
    create: { nome, estado_uf },
  });
}

async function main() {
  console.log("Seeding estados, países e tipos de serviço...");

  for (const estado of ESTADOS_BR) {
    await prisma.estado.upsert({
      where: { uf: estado.uf },
      update: { nome: estado.nome },
      create: estado,
    });
  }

  const paisByName = {};
  for (const nome of PAISES) {
    paisByName[nome] = await upsertPais(nome);
  }

  const tipoByName = {};
  for (const nome of TIPOS_SERVICO) {
    tipoByName[nome] = await prisma.tipoServico.upsert({
      where: { nome },
      update: {},
      create: { nome },
    });
  }

  console.log("Seeding admin user...");
  const senha_hash = await hashPassword(requiredPassword("ADMIN_PASSWORD"));
  const admin = await prisma.user.upsert({
    where: { email: "admin@uaishop.com.br" },
    update: { is_admin: true, senha_hash },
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

  console.log("Seeding normal user...");
  const userHash = await hashPassword(requiredPassword("USER_PASSWORD"));
  const user = await prisma.user.upsert({
    where: { email: "usuario@uaishop.com.br" },
    update: {
      senha_hash: userHash,
      is_admin: false,
      is_active: true,
      nome: "Yago",
      sobrenome: "Produtor",
      telefone: "64988887777",
      cpf: "52998224725",
      cnpj: null,
    },
    create: {
      email: "usuario@uaishop.com.br",
      nome: "Yago",
      sobrenome: "Produtor",
      telefone: "64988887777",
      cpf: "52998224725",
      senha_hash: userHash,
      is_admin: false,
    },
  });
  console.log("Created normal user:", user.email);

  console.log("Seeding brands and models...");

  const brandsData = require("./scripts/home-models-catalog");

  for (const b of brandsData) {
    const brand = await prisma.brand.upsert({
      where: { nome: b.nome },
      update: {},
      create: { nome: b.nome },
    });

    await prisma.brandPais.deleteMany({ where: { brand_id: brand.id } });
    await prisma.brandPais.createMany({
      data: b.paises.map((nome) => ({
        brand_id: brand.id,
        pais_id: paisByName[nome].id,
      })),
    });

    for (const m of b.models) {
      const existingModel = await prisma.model.findUnique({
        where: { brand_id_nome: { brand_id: brand.id, nome: m.nome } },
      });
      if (!existingModel) {
        await prisma.model.create({
          data: {
            nome: m.nome,
            ano: m.ano,
            potencia: m.potencia,
            tracao: m.tracao,
            transmissao: m.transmissao,
            combustivel: m.combustivel,
            brand_id: brand.id,
            pais_id: paisByName[m.pais].id,
          },
        });
      }
    }
  }

  console.log("Brands and models seeded successfully!");

  const demoUser = await prisma.user.findUnique({
    where: { email: "usuario@uaishop.com.br" },
  });
  const anyModel = await prisma.model.findMany({ take: 6, include: { brand: true } });

  if (demoUser && anyModel.length > 0) {
    const existing = await prisma.tractor.count({ where: { user_id: demoUser.id } });
    if (existing === 0) {
      console.log("Seeding sample tractors...");
      const samples = [
        { titulo: "Trator compacto para pequena propriedade", preco: 98000, horas_uso: 1200, cidade: "Rio Verde", uf: "GO", descricao: "Ideal para hortifruti e propriedades menores.", tipo: "Plantio", modelIndex: 0 },
        { titulo: "Trator médio versátil", preco: 185000, horas_uso: 2100, cidade: "Jataí", uf: "GO", descricao: "Bom equilíbrio entre potência e consumo.", tipo: "Preparo de Solo", modelIndex: 1 },
        { titulo: "Trator para grãos e alta demanda", preco: 420000, horas_uso: 980, cidade: "Montividiu", uf: "GO", descricao: "Alta potência para operações de maior escala.", tipo: "Misto/Outros", modelIndex: 2 },
        { titulo: "Trator pecuário 4x4", preco: 145000, horas_uso: 1500, cidade: "Mineiros", uf: "GO", descricao: "Excelente para pastagem e manejo.", tipo: "Pecuária", modelIndex: 3 },
        { titulo: "Trator multipropósito", preco: 210000, horas_uso: 800, cidade: "Rio Verde", uf: "GO", descricao: "Uso misto em fazendas médias.", tipo: "Misto/Outros", modelIndex: 4 },
      ];

      for (const s of samples) {
        const model = anyModel[s.modelIndex % anyModel.length];
        const cidade = await upsertCidade(s.cidade, s.uf);
        await prisma.tractor.create({
          data: {
            user_id: demoUser.id,
            model_id: model.id,
            cidade_id: cidade.id,
            tipo_servico_id: tipoByName[s.tipo].id,
            titulo: `${model.brand.nome} ${model.nome} — ${s.titulo}`,
            preco: s.preco,
            horas_uso: s.horas_uso,
            descricao: s.descricao,
            images: {
              create: [
                { image_url: "/images/hero-1.png", content_hash: `seed:${crypto.randomUUID()}:1` },
                { image_url: "/images/hero-3.png", content_hash: `seed:${crypto.randomUUID()}:2` },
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
