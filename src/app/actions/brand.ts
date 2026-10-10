"use server";

import { unlink } from "fs/promises";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { requireDbAdmin } from "@/lib/adminAccess";
import { resolveUploadCandidates, saveUploadBuffer } from "@/lib/storage";
import { plainLine } from "@/lib/textGuard";
import type { Prisma } from "@prisma/client";

const MAX_LOGO_BYTES = 2 * 1024 * 1024;

function logoExtension(file: File) {
  const name = file.name.toLowerCase();
  if (name.endsWith(".png") || file.type === "image/png") return "png";
  if (name.endsWith(".webp") || file.type === "image/webp") return "webp";
  if (name.endsWith(".gif") || file.type === "image/gif") return "gif";
  if (name.endsWith(".jpg") || name.endsWith(".jpeg") || file.type === "image/jpeg") return "jpg";
  return null;
}

async function readBrandLogo(formData: FormData) {
  const file = formData.get("logo");
  if (!(file instanceof File) || file.size === 0) {
    return { logo_url: undefined as string | undefined };
  }
  if (file.size > MAX_LOGO_BYTES) {
    return { error: "A imagem deve ter no máximo 2 MB." };
  }
  const ext = logoExtension(file);
  if (!ext) {
    return { error: "Envie a imagem em JPG, PNG, WEBP ou GIF." };
  }
  const buffer = Buffer.from(await file.arrayBuffer());
  const fileName = `${Date.now()}-${crypto.randomUUID()}.${ext}`;
  const logo_url = await saveUploadBuffer(buffer, fileName, "marcas");
  return { logo_url };
}

async function removeStoredLogo(url: string | null | undefined) {
  if (!url?.startsWith("/uploads/marcas/")) return;
  for (const filePath of resolveUploadCandidates(url)) {
    try {
      await unlink(filePath);
    } catch {
      // o arquivo já pode ter sido removido
    }
  }
}

function refreshBrandPages() {
  revalidatePath("/admin/marcas");
  revalidatePath("/");
  revalidatePath("/tratores");
}

async function syncBrandPaises(
  db: Prisma.TransactionClient,
  brandId: string,
  formData: FormData
) {
  const paisIds = formData
    .getAll("pais_id")
    .map((v) => String(v).trim())
    .filter(Boolean);

  await db.brandPais.deleteMany({ where: { brand_id: brandId } });
  if (paisIds.length === 0) return;

  const paises = await db.pais.findMany({
    where: { id: { in: paisIds } },
    select: { id: true },
  });

  if (paises.length === 0) return;

  await db.brandPais.createMany({
    data: paises.map((p) => ({ brand_id: brandId, pais_id: p.id })),
    skipDuplicates: true,
  });
}

export async function createBrand(formData: FormData) {
  const session = await requireDbAdmin();
  if (!session) return { error: "Acesso negado." };

  const nome = plainLine(String(formData.get("nome") || ""), 80);

  if (!nome) {
    return { error: "O nome da marca é obrigatório." };
  }

  const existing = await prisma.brand.findUnique({ where: { nome } });
  if (existing) {
    return { error: "Esta marca já está cadastrada." };
  }

  const logo = await readBrandLogo(formData);
  if (logo.error) return { error: logo.error };

  try {
    await prisma.$transaction(async (tx) => {
      const brand = await tx.brand.create({
        data: { nome, logo_url: logo.logo_url ?? null },
      });
      await syncBrandPaises(tx, brand.id, formData);
    });
  } catch (error) {
    await removeStoredLogo(logo.logo_url);
    throw error;
  }

  refreshBrandPages();
  return { success: true };
}

export async function updateBrand(id: string, formData: FormData) {
  const session = await requireDbAdmin();
  if (!session) return { error: "Acesso negado." };

  const nome = plainLine(String(formData.get("nome") || ""), 80);

  if (!nome) {
    return { error: "O nome da marca é obrigatório." };
  }

  const existing = await prisma.brand.findUnique({ where: { nome } });
  if (existing && existing.id !== id) {
    return { error: "Já existe outra marca cadastrada com este nome." };
  }

  const current = await prisma.brand.findUnique({
    where: { id },
    select: { logo_url: true },
  });
  if (!current) return { error: "Marca não encontrada." };

  const logo = await readBrandLogo(formData);
  if (logo.error) return { error: logo.error };

  const removeLogo = formData.get("remove_logo") === "true";
  const nextLogo = logo.logo_url ?? (removeLogo ? null : current.logo_url);

  try {
    await prisma.$transaction(async (tx) => {
      await tx.brand.update({
        where: { id },
        data: { nome, logo_url: nextLogo },
      });
      await syncBrandPaises(tx, id, formData);
    });
  } catch (error) {
    if (logo.logo_url) await removeStoredLogo(logo.logo_url);
    throw error;
  }

  if (nextLogo !== current.logo_url) {
    await removeStoredLogo(current.logo_url);
  }

  refreshBrandPages();
  return { success: true };
}

export async function toggleBrandStatus(id: string, currentStatus: boolean) {
  const session = await requireDbAdmin();
  if (!session) throw new Error("Acesso negado.");

  await prisma.brand.update({
    where: { id },
    data: { is_active: !currentStatus },
  });

  refreshBrandPages();
}

export async function deleteBrand(id: string) {
  const session = await requireDbAdmin();
  if (!session) return { error: "Acesso negado." };

  try {
    const current = await prisma.brand.findUnique({
      where: { id },
      select: { logo_url: true },
    });
    await prisma.brand.delete({
      where: { id },
    });
    await removeStoredLogo(current?.logo_url);
    refreshBrandPages();
    return { success: true };
  } catch (error) {
    return { error: "Não é possível excluir esta marca pois ela possui modelos ou anúncios vinculados." };
  }
}
