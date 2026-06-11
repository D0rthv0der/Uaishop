"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/auth";

export async function createBrand(formData: FormData) {
  const session = await getSession();
  if (!session?.isAdmin) return { error: "Acesso negado." };

  const nome = formData.get("nome") as string;
  const pais_origem = formData.get("pais_origem") as string | null;

  if (!nome) {
    return { error: "O nome da marca é obrigatório." };
  }

  const existing = await prisma.brand.findUnique({ where: { nome } });
  if (existing) {
    return { error: "Esta marca já está cadastrada." };
  }

  await prisma.brand.create({
    data: {
      nome,
      pais_origem,
    },
  });

  revalidatePath("/admin/marcas");
  return { success: true };
}

export async function updateBrand(id: string, formData: FormData) {
  const session = await getSession();
  if (!session?.isAdmin) return { error: "Acesso negado." };

  const nome = formData.get("nome") as string;
  const pais_origem = formData.get("pais_origem") as string | null;

  if (!nome) {
    return { error: "O nome da marca é obrigatório." };
  }

  const existing = await prisma.brand.findUnique({ where: { nome } });
  if (existing && existing.id !== id) {
    return { error: "Já existe outra marca cadastrada com este nome." };
  }

  await prisma.brand.update({
    where: { id },
    data: {
      nome,
      pais_origem,
    },
  });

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
