"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { requireDbAdmin } from "@/lib/adminAccess";
import { plainLine } from "@/lib/textGuard";

export async function createModel(formData: FormData) {
  const session = await requireDbAdmin();
  if (!session) return { error: "Acesso negado." };

  const brand_id = formData.get("brand_id") as string;
  const nome = plainLine(String(formData.get("nome") || ""), 80);
  const ano = parseInt(formData.get("ano") as string, 10);
  const potencia = parseFloat(formData.get("potencia") as string);
  const tracao = plainLine(String(formData.get("tracao") || ""), 60);
  const transmissao = plainLine(String(formData.get("transmissao") || ""), 60);
  const pais_id = formData.get("pais_id") as string;
  const combustivel = plainLine(String(formData.get("combustivel") || ""), 40);

  if (!nome || !brand_id || !pais_id || isNaN(ano) || isNaN(potencia)) {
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
      pais_id,
      combustivel,
    },
  });

  revalidatePath("/admin/modelos");
  return { success: true };
}

export async function updateModel(id: string, formData: FormData) {
  const session = await requireDbAdmin();
  if (!session) return { error: "Acesso negado." };

  const brand_id = formData.get("brand_id") as string;
  const nome = plainLine(String(formData.get("nome") || ""), 80);
  const ano = parseInt(formData.get("ano") as string, 10);
  const potencia = parseFloat(formData.get("potencia") as string);
  const tracao = plainLine(String(formData.get("tracao") || ""), 60);
  const transmissao = plainLine(String(formData.get("transmissao") || ""), 60);
  const pais_id = formData.get("pais_id") as string;
  const combustivel = plainLine(String(formData.get("combustivel") || ""), 40);

  if (!nome || !brand_id || !pais_id || isNaN(ano) || isNaN(potencia)) {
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
      pais_id,
      combustivel,
    },
  });

  revalidatePath("/admin/modelos");
  return { success: true };
}

export async function toggleModelStatus(id: string, currentStatus: boolean) {
  const session = await requireDbAdmin();
  if (!session) throw new Error("Acesso negado.");

  await prisma.model.update({
    where: { id },
    data: { is_active: !currentStatus },
  });

  revalidatePath("/admin/modelos");
}

export async function deleteModel(id: string) {
  const session = await requireDbAdmin();
  if (!session) return { error: "Acesso negado." };

  try {
    await prisma.model.delete({
      where: { id },
    });
    revalidatePath("/admin/modelos");
    return { success: true };
  } catch {
    return { error: "Não é possível excluir este modelo pois ele possui anúncios vinculados." };
  }
}

export async function getModelsByBrand(brand_id: string) {
  return await prisma.model.findMany({
    where: { brand_id, is_active: true },
    orderBy: { nome: "asc" },
  });
}

