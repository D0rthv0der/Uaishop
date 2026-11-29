"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { requireDbAdmin } from "@/lib/adminAccess";
import { refreshHomePublicCache } from "@/lib/homeCache";
import { plainLine } from "@/lib/textGuard";

const TRACOES = new Set(["4x2", "4x4", "Esteira"]);

function refreshModelPages() {
  refreshHomePublicCache();
  revalidatePath("/admin/modelos");
  revalidatePath("/");
  revalidatePath("/tratores");
}

function modeloIncompleto(campos: {
  nome: string;
  brand_id: string;
  pais_id: string;
  ano: number;
  potencia: number;
  tracao: string;
  transmissao: string;
}) {
  if (
    !campos.nome ||
    !campos.brand_id ||
    !campos.pais_id ||
    Number.isNaN(campos.ano) ||
    Number.isNaN(campos.potencia) ||
    !TRACOES.has(campos.tracao) ||
    !campos.transmissao
  ) {
    return { error: "Preencha todos os campos obrigatórios corretamente." as const };
  }
  return null;
}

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

  const incompleto = modeloIncompleto({
    nome,
    brand_id,
    pais_id,
    ano,
    potencia,
    tracao,
    transmissao,
  });
  if (incompleto) return incompleto;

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

  refreshModelPages();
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

  const incompleto = modeloIncompleto({
    nome,
    brand_id,
    pais_id,
    ano,
    potencia,
    tracao,
    transmissao,
  });
  if (incompleto) return incompleto;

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

  refreshModelPages();
  return { success: true };
}

export async function toggleModelStatus(id: string, currentStatus?: boolean) {
  void currentStatus;
  const session = await requireDbAdmin();
  if (!session) return { error: "Acesso negado." };

  const current = await prisma.model.findUnique({
    where: { id },
    select: { is_active: true },
  });
  if (!current) return { error: "Modelo não encontrado." };

  try {
    await prisma.model.update({
      where: { id },
      data: { is_active: !current.is_active },
    });
  } catch (error) {
    console.error("[uaishop] alternar modelo", error);
    return { error: "Não foi possível alterar o status do modelo." };
  }

  refreshModelPages();
  return { success: true };
}

export async function deleteModel(id: string) {
  const session = await requireDbAdmin();
  if (!session) return { error: "Acesso negado." };

  try {
    await prisma.model.delete({
      where: { id },
    });
    refreshModelPages();
    return { success: true };
  } catch {
    return { error: "Não é possível excluir este modelo pois ele possui anúncios vinculados." };
  }
}

export async function getModelsByBrand(brand_id: string) {
  return await prisma.model.findMany({
    where: { brand_id, is_active: true },
    orderBy: { nome: "asc" },
    select: {
      id: true,
      nome: true,
      ano: true,
      potencia: true,
      tracao: true,
      transmissao: true,
      combustivel: true,
      brand_id: true,
      pais_id: true,
    },
  });
}
