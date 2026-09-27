const fs = require("fs");
const path = require("path");
const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();
const SOURCE_DIR = process.env.SEED_LISTINGS_DIR || path.join(__dirname, "..", "data", "seed-listings");
const UPLOAD_DIR = process.env.UPLOAD_DIR || path.join(process.cwd(), "data", "uploads");
const SELLER_EMAIL = "usuario@uaishop.com.br";

const CIDADES = [
  ["Rio Verde", "GO"],
  ["Jataí", "GO"],
  ["Montividiu", "GO"],
  ["Mineiros", "GO"],
  ["Santa Helena de Goiás", "GO"],
  ["Acreúna", "GO"],
  ["Quirinópolis", "GO"],
  ["Caiapônia", "GO"],
];

function tipoPorPotencia(cv) {
  if (cv < 80) return "Pecuária";
  if (cv < 120) return "Plantio";
  if (cv < 200) return "Preparo de Solo";
  if (cv < 300) return "Misto/Outros";
  return "Transporte";
}

function precoPorPotencia(cv) {
  return Math.round((42000 + cv * 1650) / 1000) * 1000;
}

function horasPorAno(ano) {
  const idade = Math.max(1, 2026 - Number(ano || 2022));
  return Math.min(6500, 700 + idade * 280);
}

async function upsertCidade(nome, estado_uf) {
  return prisma.cidade.upsert({
    where: { nome_estado_uf: { nome, estado_uf } },
    update: {},
    create: { nome, estado_uf },
  });
}

function descricao(model, files) {
  const creditos = files
    .map((file) => `${file.title.replace(/^File:/, "")} (${file.license}, ${file.artist})`)
    .join("; ");
  return [
    `${model.brand.nome} ${model.nome} com ${model.potencia} cv, tração ${model.tracao}, transmissão ${model.transmissao} e combustível ${model.combustivel}.`,
    `Ano de fabricação ${model.ano}. Máquina usada, em condições de trabalho.`,
    `Fotos do modelo no Wikimedia Commons, com licença aberta: ${creditos}.`,
  ].join("\n\n");
}

async function main() {
  const catalogPath = path.join(SOURCE_DIR, "catalog.json");
  if (!fs.existsSync(catalogPath)) {
    throw new Error(`catalog.json não encontrado em ${SOURCE_DIR}`);
  }

  const catalog = JSON.parse(fs.readFileSync(catalogPath, "utf8"));
  const seller = await prisma.user.findUnique({ where: { email: SELLER_EMAIL } });
  if (!seller) throw new Error(`Usuário ${SELLER_EMAIL} não encontrado`);

  const tipos = await prisma.tipoServico.findMany();
  const tipoByName = Object.fromEntries(tipos.map((tipo) => [tipo.nome, tipo]));

  fs.mkdirSync(UPLOAD_DIR, { recursive: true });

  let criados = 0;
  let pulados = 0;

  for (const [index, item] of catalog.entries()) {
    const brand = await prisma.brand.findUnique({ where: { nome: item.marca } });
    if (!brand) {
      console.log(`Marca não encontrada: ${item.marca}`);
      pulados += 1;
      continue;
    }

    const model = await prisma.model.findUnique({
      where: { brand_id_nome: { brand_id: brand.id, nome: item.modelo } },
      include: { brand: true },
    });
    if (!model) {
      console.log(`Modelo não encontrado: ${item.marca} ${item.modelo}`);
      pulados += 1;
      continue;
    }

    const already = await prisma.tractor.findFirst({
      where: { user_id: seller.id, model_id: model.id, is_active: true },
    });
    if (already) {
      console.log(`Já existe: ${item.marca} ${item.modelo}`);
      pulados += 1;
      continue;
    }

    const photoBuffers = item.files.map((file) => {
      const abs = path.join(SOURCE_DIR, file.name);
      if (!fs.existsSync(abs)) throw new Error(`Arquivo ausente: ${abs}`);
      return { ...file, buffer: fs.readFileSync(abs) };
    });
    if (photoBuffers.length < 2) {
      console.log(`Menos de 2 fotos: ${item.marca} ${item.modelo}`);
      pulados += 1;
      continue;
    }

    for (const photo of photoBuffers) {
      const duplicated = await prisma.tractorImage.findUnique({
        where: { content_hash: photo.hash },
        select: { id: true },
      });
      if (duplicated) {
        throw new Error(`Hash repetido em ${photo.name}`);
      }
    }

    const tipoNome = tipoPorPotencia(model.potencia);
    const tipo = tipoByName[tipoNome] || tipoByName["Misto/Outros"];
    const [cidadeNome, uf] = CIDADES[index % CIDADES.length];
    const cidade = await upsertCidade(cidadeNome, uf);

    const tractor = await prisma.tractor.create({
      data: {
        user_id: seller.id,
        model_id: model.id,
        cidade_id: cidade.id,
        tipo_servico_id: tipo.id,
        titulo: `${model.brand.nome} ${model.nome}`,
        preco: precoPorPotencia(model.potencia),
        horas_uso: horasPorAno(model.ano),
        ano_fabricacao: model.ano,
        descricao: descricao(model, item.files),
      },
    });

    for (const [photoIndex, photo] of photoBuffers.entries()) {
      const safe = photo.name.replace(/[^a-zA-Z0-9.-]/g, "") || "foto.jpg";
      const fileName = `${tractor.id}-${Date.now()}-${photoIndex}-${safe}`;
      fs.writeFileSync(path.join(UPLOAD_DIR, fileName), photo.buffer);
      await prisma.tractorImage.create({
        data: {
          tractor_id: tractor.id,
          image_url: `/uploads/${fileName}`,
          content_hash: photo.hash,
          tipo: "anuncio",
        },
      });
    }

    criados += 1;
    console.log(`Criado: ${tractor.titulo} (${cidadeNome}/${uf})`);
  }

  console.log(`\nAnúncios criados: ${criados}. Pulados: ${pulados}.`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
