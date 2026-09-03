"use server";

import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import { upsertCidade } from "@/lib/geo";
import { saveUploadBuffer, saveUploadFile } from "@/lib/storage";
import { hashImageBytes, hashImageFile } from "@/lib/imageHash";
import { validateTractorImage } from "@/lib/validateTractorImage";
import { Prisma } from "@prisma/client";
import { notifyPriceDropForTractor } from "@/lib/priceMonitor";
import { validateVideoFile } from "@/lib/video";

const DUPLICATE_PHOTO_ERROR =
  "Esta foto já foi usada em outro anúncio. Envie fotos originais para não publicar anúncios duplicados.";

async function saveVideoFile(file: File, tractorId: string) {
  const safeName = file.name.replace(/[^a-zA-Z0-9.-]/g, "") || "video.mp4";
  const fileName = `${tractorId}-video-${Date.now()}-${safeName}`;
  return saveUploadFile(file, fileName, "videos");
}

async function persistOptionalVideos(tractorId: string, formData: FormData) {
  const file = formData.get("video");

  if (file instanceof File && file.size > 0) {
    const check = validateVideoFile(file);
    if ("error" in check) return check;
    const video_url = await saveVideoFile(file, tractorId);
    await prisma.tractorVideo.create({
      data: { tractor_id: tractorId, video_url },
    });
  }

  return { ok: true as const };
}

export async function attachTractorVideo(tractorId: string, formData: FormData) {
  const session = await getSession();
  if (!session) {
    return { error: "Você precisa estar autenticado." };
  }

  const tractor = await prisma.tractor.findUnique({
    where: { id: tractorId },
    select: { id: true, user_id: true },
  });
  if (!tractor || tractor.user_id !== session.userId) {
    return { error: "Anúncio não encontrado ou sem permissão." };
  }

  const result = await persistOptionalVideos(tractorId, formData);
  if ("error" in result) return result;

  revalidatePath("/");
  revalidatePath("/anuncios");
  revalidatePath(`/anuncios/${tractorId}`);
  return { success: true };
}

export async function createTractor(
  formData: FormData
): Promise<{ error: string } | { success: true; id: string }> {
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
  if ("error" in local) return { error: local.error || "Localização inválida." };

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

  for (const file of validFiles) {
    const typeOk = /\.(jpe?g|png|webp|gif)$/i.test(file.name) ||
      (file.type && file.type.startsWith("image/") && !file.type.includes("svg"));
    if (!typeOk) {
      return { error: "Envie fotos do trator em JPG, PNG ou WEBP." };
    }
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

  try {
    for (const item of prepared) {
      const safe = item.file.name.replace(/[^a-zA-Z0-9.-]/g, "") || "foto.jpg";
      const fileName = `${tractor.id}-${Date.now()}-${safe}`;
      const image_url = await saveUploadBuffer(item.buffer, fileName);

      await prisma.tractorImage.create({
        data: {
          tractor_id: tractor.id,
          image_url,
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

  await notifyPriceDropForTractor(id, oldPrice, preco, titulo);

  const removerIds = formData
    .getAll("remover_video")
    .map(String)
    .filter(Boolean);
  if (removerIds.length > 0) {
    await prisma.tractorVideo.deleteMany({
      where: { tractor_id: id, id: { in: removerIds } },
    });
  }

  revalidatePath("/");
  revalidatePath("/anuncios");
  revalidatePath(`/anuncios/${id}`);
  revalidatePath("/favoritos");
  revalidatePath("/notificacoes");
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
