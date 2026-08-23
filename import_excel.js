const { PrismaClient } = require("@prisma/client");
const xlsx = require("xlsx");

const prisma = new PrismaClient();

async function importData() {
  console.log("Reading Modelos...");
  const wbModelos = xlsx.readFile('./Documentação/Modelos.xlsx');
  const modelosData = xlsx.utils.sheet_to_json(wbModelos.Sheets[wbModelos.SheetNames[0]]);

  let modelosCount = 0;
  for (const row of modelosData) {
    if (!row.Modelo || !row.Marca) continue;
    
    const brandName = String(row.Marca).trim();
    const modelName = String(row.Modelo).trim();
    const year = parseInt(row.Ano) || 2020;
    
    const brand = await prisma.brand.findUnique({
      where: { nome: brandName }
    });
    
    if (!brand) {
      console.log(`Brand ${brandName} not found for model ${modelName}. Skipping.`);
      continue;
    }
    
    const existingModel = await prisma.model.findUnique({
      where: { brand_id_nome: { brand_id: brand.id, nome: modelName } }
    });
    
    let potencia = 100;
    if (row['Potência']) {
      const parsed = parseFloat(String(row['Potência']).replace(/[^\d.,]/g, '').replace(',', '.'));
      if (!isNaN(parsed)) potencia = parsed;
    }
    
    const paisNome = row['País de Fabricação'] ? String(row['País de Fabricação']).trim() : "Brasil";
    
    if (!existingModel) {
      await prisma.model.create({
        data: {
          brand_id: brand.id,
          nome: modelName,
          ano: year,
          potencia: potencia,
          tracao: row['Tração'] ? String(row['Tração']).trim() : "4x4",
          transmissao: row['Transmissão'] ? String(row['Transmissão']).trim() : "Mecânica",
          pais_id: (await prisma.pais.upsert({
            where: { nome: paisNome },
            update: {},
            create: { nome: paisNome },
          })).id,
          combustivel: row['Combustível'] ? String(row['Combustível']).trim() : "Diesel"
        }
      });
      modelosCount++;
    }
  }
  
  console.log(`${modelosCount} new Modelos imported!`);
}

importData()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
