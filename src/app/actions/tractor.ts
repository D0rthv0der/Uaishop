"use server";

import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { upsertCidade } from "@/lib/geo";
import { hashImageBytes, hashImageFile } from "@/lib/imageHash";
import { validateTractorImage, validateTractorImages } from "@/lib/validateTractorImage";
import { Prisma } from "@prisma/client";

const DUPLICATE_PHOTO_ERROR =
  "Esta foto já foi usada em outro anúncio. Envie fotos originais para não publicar anúncios duplicados.";

async function ensureUploadsDir() {
  const dir = path.join(process.cwd(), "public", "uploads");
  await mkdir(dir, { recursive: true });
  return dir;
}

async function notifyPriceDrop(
  tractorId: string,
  oldPrice: number,
  newPrice: number,
  titulo: string
) {
  if (newPrice >= oldPrice) return;
  if (!process.env.RESEND_API_KEY) return;

  const favorites = await prisma.favorite.findMany({
    where: { tractor_id: tractorId },
    include: { user: { select: { email: true, nome: true } } },
  });

  if (favorites.length === 0) return;

  try {
    const { Resend } = await import("resend");
    const resend = new Resend(process.env.RESEND_API_KEY);
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    const fmt = (n: number) =>
      new Intl.NumberFormat("pt-BR", {
        style: "currency",
        currency: "BRL",
      }).format(n);

    for (const fav of favorites) {
      await resend.emails.send({
        from: "Equipe UaiShop <onboarding@resend.dev>",
        to: fav.user.email,
        subject: `Queda de preço: ${titulo}`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color:#15803d">Boa notícia, ${fav.user.nome}!</h2>
            <p>O trator favoritado <strong>${titulo}</strong> teve redução de preço.</p>
            <p>De <s>${fmt(oldPrice)}</s> para <strong>${fmt(newPrice)}</strong>.</p>
            <p><a href="${appUrl}/anuncios/${tractorId}" style="background:#15803d;color:#fff;padding:10px 16px;border-radius:6px;text-decoration:none;display:inline-block;">Ver anúncio</a></p>
          </div>
        `,
      });
    }
  } catch (error) {
    console.error("Falha ao notificar queda de preço:", error);
  }
}

export async function createTractor(formData: FormData) {
  const session = await getSession();
  if (!session) {
    return { error: "Você precisa estar autenticado para anunciar." };
  }

  const titulo = formData.get("titulo") as string;
  const preco = parseFloat(formData.get("preco") as string);
  const model_id = formData.get("model_id") as string;
  const horas_uso = parseInt(formData.get("horas_uso") as string, 10);
  const descricao = formData.get("descricao") as string;
  const historico_manutencao = formData.get("historico_manutencao") as
    | string
    | null;
  const tipo_servico_id = formData.get("tipo_servico_id") as string;

  const files = formData.getAll("fotos") as File[];

  if (
    !titulo ||
    !model_id ||
    isNaN(preco) ||
    isNaN(horas_uso) ||
    !descricao ||
    !tipo_servico_id
  ) {
    return { error: "Preencha todos os campos obrigatórios corretamente." };
  }

  const local = await upsertCidade(
    formData.get("cidade") as string,
    formData.get("estado_uf") as string
  );
  if ("error" in local) return local;

  const tipo = await prisma.tipoServico.findUnique({
    where: { id: tipo_servico_id },
  });
  if (!tipo) {
    return { error: "Tipo de serviço inválido." };
  }

  const validFiles = files.filter((file) => file && file.size > 0);

  if (validFiles.length < 2) {
    return { error: "É obrigatório enviar no mínimo 2 fotos do trator." };
  }

  const photoCheck = await validateTractorImages(validFiles);
  if (!photoCheck.ok) {
    return { error: photoCheck.error };
  }

  const prepared: { file: File; buffer: Buffer; hash: string }[] = [];
  const hashesInBatch = new Set<string>();

  for (const file of validFiles) {
    const buffer = Buffer.from(await file.arrayBuffer());
    const hash = await hashImageBytes(buffer);

    if (hashesInBatch.has(hash)) {
      return {
        error: `A foto "${file.name}" está repetida neste anúncio. Envie fotos diferentes.`,
      };
    }
    hashesInBatch.add(hash);
    prepared.push({ file, buffer, hash });
  }

  const duplicated = await prisma.tractorImage.findFirst({
    where: { content_hash: { in: [...hashesInBatch] } },
    select: { id: true },
  });
  if (duplicated) {
    return { error: DUPLICATE_PHOTO_ERROR };
  }

  const tractor = await prisma.tractor.create({
    data: {
      user_id: session.userId,
      model_id,
      cidade_id: local.cidade.id,
      tipo_servico_id,
      titulo,
      preco,
      horas_uso,
      descricao,
      historico_manutencao,
    },
  });

  await ensureUploadsDir();

  try {
    for (const item of prepared) {
      const fileName = `${tractor.id}-${Date.now()}-${item.file.name.replace(/[^a-zA-Z0-9.-]/g, "")}`;
      const filePath = path.join(process.cwd(), "public", "uploads", fileName);

      await writeFile(filePath, item.buffer);

      await prisma.tractorImage.create({
        data: {
          tractor_id: tractor.id,
          image_url: `/uploads/${fileName}`,
          content_hash: item.hash,
        },
      });
    }
  } catch (error) {
    await prisma.tractor.delete({ where: { id: tractor.id } }).catch(() => undefined);

    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return { error: DUPLICATE_PHOTO_ERROR };
    }

    throw error;
  }

  revalidatePath("/");
  revalidatePath("/anuncios");
  return { success: true, id: tractor.id };
}

export async function checkTractorPhoto(formData: FormData) {
  const session = await getSession();
  if (!session) {
    return { ok: false as const, error: "Você precisa estar autenticado." };
  }

  const file = formData.get("foto");
  if (!(file instanceof File) || file.size === 0) {
    return { ok: false as const, error: "Nenhuma foto enviada." };
  }

  const photoCheck = await validateTractorImage(file);
  if (!photoCheck.ok) return photoCheck;

  const hash = await hashImageFile(file);
  const duplicated = await prisma.tractorImage.findUnique({
    where: { content_hash: hash },
    select: { id: true },
  });

  if (duplicated) {
    return {
      ok: false as const,
      error: `A foto "${file.name}" já foi usada em outro anúncio. Envie fotos originais.`,
    };
  }

  return { ok: true as const, hash };
}

export async function updateTractor(formData: FormData) {
  const session = await getSession();
  if (!session) {
    return { error: "Você precisa estar autenticado." };
  }

  const id = formData.get("id") as string;
  const titulo = formData.get("titulo") as string;
  const preco = parseFloat(formData.get("preco") as string);
  const model_id = formData.get("model_id") as string;
  const horas_uso = parseInt(formData.get("horas_uso") as string, 10);
  const descricao = formData.get("descricao") as string;
  const historico_manutencao = formData.get("historico_manutencao") as
    | string
    | null;
  const tipo_servico_id = formData.get("tipo_servico_id") as string;

  if (
    !id ||
    !titulo ||
    !model_id ||
    isNaN(preco) ||
    isNaN(horas_uso) ||
    !descricao ||
    !tipo_servico_id
  ) {
    return { error: "Preencha todos os campos obrigatórios corretamente." };
  }

  const local = await upsertCidade(
    formData.get("cidade") as string,
    formData.get("estado_uf") as string
  );
  if ("error" in local) return local;

  const tipo = await prisma.tipoServico.findUnique({
    where: { id: tipo_servico_id },
  });
  if (!tipo) {
    return { error: "Tipo de serviço inválido." };
  }

  const existing = await prisma.tractor.findUnique({ where: { id } });
  if (!existing || existing.user_id !== session.userId) {
    return { error: "Anúncio não encontrado ou sem permissão." };
  }

  const oldPrice = existing.preco;

  await prisma.tractor.update({
    where: { id },
    data: {
      titulo,
      preco,
      model_id,
      horas_uso,
      cidade_id: local.cidade.id,
      tipo_servico_id,
      descricao,
      historico_manutencao,
    },
  });

  await notifyPriceDrop(id, oldPrice, preco, titulo);

  revalidatePath("/");
  revalidatePath("/anuncios");
  revalidatePath(`/anuncios/${id}`);
  revalidatePath("/favoritos");
  return { success: true };
}

export async function toggleTractorActive(tractorId: string) {
  const session = await getSession();
  if (!session) {
    return { error: "Você precisa estar autenticado." };
  }

  const existing = await prisma.tractor.findUnique({ where: { id: tractorId } });
  if (!existing || existing.user_id !== session.userId) {
    return { error: "Anúncio não encontrado ou sem permissão." };
  }

  await prisma.tractor.update({
    where: { id: tractorId },
    data: { is_active: !existing.is_active },
  });

  revalidatePath("/");
  revalidatePath("/anuncios");
  revalidatePath(`/anuncios/${tractorId}`);
  return { success: true, is_active: !existing.is_active };
}
