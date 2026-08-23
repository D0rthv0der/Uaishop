"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/auth";

async function syncBrandPaises(brandId: string, formData: FormData) {
  const paisIds = formData
    .getAll("pais_id")
    .map((v) => String(v).trim())
    .filter(Boolean);

  await prisma.brandPais.deleteMany({ where: { brand_id: brandId } });
  if (paisIds.length === 0) return;

  const paises = await prisma.pais.findMany({
    where: { id: { in: paisIds } },
    select: { id: true },
  });

  if (paises.length === 0) return;

  await prisma.brandPais.createMany({
    data: paises.map((p) => ({ brand_id: brandId, pais_id: p.id })),
    skipDuplicates: true,
  });
}

export async function createBrand(formData: FormData) {
  const session = await getSession();
  if (!session?.isAdmin) return { error: "Acesso negado." };

  const nome = formData.get("nome") as string;

  if (!nome) {
    return { error: "O nome da marca é obrigatório." };
  }

  const existing = await prisma.brand.findUnique({ where: { nome } });
  if (existing) {
    return { error: "Esta marca já está cadastrada." };
  }

  const brand = await prisma.brand.create({
    data: { nome },
  });
  await syncBrandPaises(brand.id, formData);

  revalidatePath("/admin/marcas");
  return { success: true };
}

export async function updateBrand(id: string, formData: FormData) {
  const session = await getSession();
  if (!session?.isAdmin) return { error: "Acesso negado." };

  const nome = formData.get("nome") as string;

  if (!nome) {
    return { error: "O nome da marca é obrigatório." };
  }

  const existing = await prisma.brand.findUnique({ where: { nome } });
  if (existing && existing.id !== id) {
    return { error: "Já existe outra marca cadastrada com este nome." };
  }

  await prisma.brand.update({
    where: { id },
    data: { nome },
  });
  await syncBrandPaises(id, formData);

  revalidatePath("/admin/marcas");
  return { success: true };
}

export async function toggleBrandStatus(id: string, currentStatus: boolean) {
  const session = await getSession();
  if (!session?.isAdmin) throw new Error("Acesso negado.");

  await prisma.brand.update({
    where: { id },
    data: { is_active: !currentStatus },
  });

  revalidatePath("/admin/marcas");
}

export async function deleteBrand(id: string) {
  const session = await getSession();
  if (!session?.isAdmin) return { error: "Acesso negado." };

  try {
    await prisma.brand.delete({
      where: { id },
    });
    revalidatePath("/admin/marcas");
    return { success: true };
  } catch (error) {
    return { error: "Não é possível excluir esta marca pois ela possui modelos ou anúncios vinculados." };
  }
}
