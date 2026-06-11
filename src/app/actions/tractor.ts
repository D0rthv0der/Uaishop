"use server";

import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import { writeFile } from "fs/promises";
import path from "path";

export async function createTractor(formData: FormData) {
  const session = await getSession();
  if (!session) {
    return { error: "Você precisa estar autenticado para anunciar." };
  }

  const titulo = formData.get("titulo") as string;
  const preco = parseFloat(formData.get("preco") as string);
  const model_id = formData.get("model_id") as string;
  const horas_uso = parseInt(formData.get("horas_uso") as string, 10);
  const cidade_estado = formData.get("cidade_estado") as string;
  const descricao = formData.get("descricao") as string;
  const historico_manutencao = formData.get("historico_manutencao") as string | null;
  const tipo_servico = formData.get("tipo_servico") as string;
  
  const files = formData.getAll("fotos") as File[];

  if (!titulo || !model_id || isNaN(preco) || isNaN(horas_uso) || !cidade_estado || !descricao || !tipo_servico) {
    return { error: "Preencha todos os campos obrigatórios corretamente." };
  }

  if (files.length < 2) {
    return { error: "É obrigatório enviar no mínimo 2 fotos do trator." };
  }

  // Create the tractor
  const tractor = await prisma.tractor.create({
    data: {
      user_id: session.userId,
      model_id,
      titulo,
      preco,
      horas_uso,
      cidade_estado,
      descricao,
      historico_manutencao,
      tipo_servico,
    },
  });

  // Handle files
  for (const file of files) {
    if (file.size > 0) {
      const bytes = await file.arrayBuffer();
      const buffer = Buffer.from(bytes);
      
      const fileName = `${tractor.id}-${Date.now()}-${file.name.replace(/[^a-zA-Z0-9.-]/g, "")}`;
      const filePath = path.join(process.cwd(), "public", "uploads", fileName);
      
      await writeFile(filePath, buffer);
      
      await prisma.tractorImage.create({
        data: {
          tractor_id: tractor.id,
          image_url: `/uploads/${fileName}`,
        },
      });
    }
  }

  revalidatePath("/");
  return { success: true };
}
