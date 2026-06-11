"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/auth";

export async function createModel(formData: FormData) {
  const session = await getSession();
  if (!session?.isAdmin) return { error: "Acesso negado." };

  const brand_id = formData.get("brand_id") as string;
  const nome = formData.get("nome") as string;
  const ano = parseInt(formData.get("ano") as string, 10);
  const potencia = parseFloat(formData.get("potencia") as string);
  const tracao = formData.get("tracao") as string;
  const transmissao = formData.get("transmissao") as string;
  const pais_fabricacao = formData.get("pais_fabricacao") as string;
  const combustivel = formData.get("combustivel") as string;

  if (!nome || !brand_id || isNaN(ano) || isNaN(potencia)) {
    return { error: "Preencha todos os campos obrigatórios corretamente." };
  }

  const existing = await prisma.model.findUnique({
    where: {
      brand_id_nome: {
        brand_id,
        nome,
      },
    },
  });

  if (existing) {
    return { error: "Este modelo já está cadastrado para esta marca." };
  }

  await prisma.model.create({
    data: {
      brand_id,
      nome,
      ano,
      potencia,
      tracao,
      transmissao,
      pais_fabricacao,
      combustivel,
    },
  });

  revalidatePath("/admin/modelos");
  return { success: true };
}

export async function updateModel(id: string, formData: FormData) {
  const session = await getSession();
  if (!session?.isAdmin) return { error: "Acesso negado." };

  const brand_id = formData.get("brand_id") as string;
  const nome = formData.get("nome") as string;
  const ano = parseInt(formData.get("ano") as string, 10);
  const potencia = parseFloat(formData.get("potencia") as string);
  const tracao = formData.get("tracao") as string;
  const transmissao = formData.get("transmissao") as string;
  const pais_fabricacao = formData.get("pais_fabricacao") as string;
  const combustivel = formData.get("combustivel") as string;

  if (!nome || !brand_id || isNaN(ano) || isNaN(potencia)) {
    return { error: "Preencha todos os campos obrigatórios corretamente." };
  }

  const existing = await prisma.model.findUnique({
    where: {
      brand_id_nome: {
        brand_id,
        nome,
      },
    },
  });

  if (existing && existing.id !== id) {
    return { error: "Este modelo já está cadastrado para esta marca." };
  }

  await prisma.model.update({
    where: { id },
    data: {
      brand_id,
      nome,
      ano,
      potencia,
      tracao,
      transmissao,
      pais_fabricacao,
      combustivel,
    },
  });

  revalidatePath("/admin/modelos");
  return { success: true };
}

export async function toggleModelStatus(id: string, currentStatus: boolean) {
  const session = await getSession();
  if (!session?.isAdmin) throw new Error("Acesso negado.");

  await prisma.model.update({
    where: { id },
    data: { is_active: !currentStatus },
  });

  revalidatePath("/admin/modelos");
}

export async function deleteModel(id: string) {
  const session = await getSession();
  if (!session?.isAdmin) return { error: "Acesso negado." };

  try {
    await prisma.model.delete({
      where: { id },
    });
    revalidatePath("/admin/modelos");
    return { success: true };
  } catch (error) {
    return { error: "Não é possível excluir este modelo pois ele possui anúncios vinculados." };
  }
}

export async function getModelsByBrand(brand_id: string) {
  return await prisma.model.findMany({
    where: { brand_id, is_active: true },
    orderBy: { nome: "asc" },
  });
}

