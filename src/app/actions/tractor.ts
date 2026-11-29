"use server";

import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import { refreshHomePublicCache } from "@/lib/homeCache";
import { upsertCidade } from "@/lib/geo";
import { unlink } from "fs/promises";
import { saveUploadBuffer, saveUploadFile, resolveUploadCandidates } from "@/lib/storage";
import { hashImageBytes } from "@/lib/imageHash";
import { assertListingPhotoSize, optimizeListingPhoto } from "@/lib/imageOptimize";
import { listingCompanionUrls } from "@/lib/mediaVariants";
import { Prisma } from "@prisma/client";
import { notifyPriceDropForTractor } from "@/lib/priceMonitor";
import { validateVideoFile } from "@/lib/video";
import { LISTING_MEDIA_ANUNCIO } from "@/lib/listingMedia";
import { plainBlock, plainLine } from "@/lib/textGuard";
import { MAX_LISTING_PHOTO_BYTES, imageKindFromBytes, imageTooLargeMessage } from "@/lib/imageFile";

const DUPLICATE_PHOTO_ERROR =
  "Esta foto já foi usada em outro anúncio. Envie fotos originais para não publicar anúncios duplicados.";

const SPECS_IGUAIS =
  "Você já tem um anúncio ativo deste modelo com o mesmo ano e as mesmas horas de uso. Altere essas especificações para publicar outro.";

async function sameSpecsAlreadyPublished(
  userId: string,
  modelId: string,
  specs: { ano_fabricacao: number | null; horas_uso: number },
  exceptId?: string
) {
  const outro = await prisma.tractor.findFirst({
    where: {
      user_id: userId,
      model_id: modelId,
      is_active: true,
      horas_uso: specs.horas_uso,
      ano_fabricacao: specs.ano_fabricacao,
      ...(exceptId ? { id: { not: exceptId } } : {}),
    },
    select: { id: true },
  });
  return Boolean(outro);
}

function collectImageFiles(formData: FormData, field: string) {
  return (formData.getAll(field) as File[]).filter(
    (file) => file && file.size > 0
  );
}

async function saveVideoFile(file: File, tractorId: string, ext: "mp4" | "webm" | "mov") {
  const fileName = `${tractorId}-video-${Date.now()}.${ext}`;
  return saveUploadFile(file, fileName, "videos");
}

async function requireActiveModel(modelId: string) {
  const model = await prisma.model.findFirst({
    where: { id: modelId, is_active: true, brand: { is_active: true } },
    select: { id: true },
  });
  if (!model) {
    return { error: "Selecione uma marca e um modelo ativos." as const };
  }
  return { ok: true as const };
}

async function persistOptionalVideos(tractorId: string, formData: FormData) {
  const file = formData.get("video");

  if (file instanceof File && file.size > 0) {
    const current = await prisma.tractorVideo.count({ where: { tractor_id: tractorId } });
    if (current >= 1) {
      return { error: "Este anúncio já tem um vídeo. Remova o atual para enviar outro." };
    }
    const check = await validateVideoFile(file);
    if ("error" in check) return check;
    const video_url = await saveVideoFile(file, tractorId, check.ext);
    try {
      await prisma.tractorVideo.create({
        data: { tractor_id: tractorId, video_url, tipo: LISTING_MEDIA_ANUNCIO },
      });
    } catch (error) {
      await removeUploadUrls([video_url]);
      console.error("[uaishop] salvar vídeo do anúncio", error);
      return { error: "Não foi possível salvar o vídeo. Tente novamente." };
    }
  }

  return { ok: true as const };
}

async function prepareImageUploads(
  files: File[],
  exceptTractorId?: string
): Promise<
  | { error: string }
  | { prepared: { buffer: Buffer; hash: string; tipo: string; ext: string }[] }
> {
  if (files.length === 0) return { prepared: [] };

  const prepared: { buffer: Buffer; hash: string; tipo: string; ext: string }[] = [];
  const hashesInBatch = new Set<string>();

  for (const file of files) {
    if (file.size > MAX_LISTING_PHOTO_BYTES) {
      return { error: imageTooLargeMessage(MAX_LISTING_PHOTO_BYTES) };
    }
    const buffer = Buffer.from(await file.arrayBuffer());
    const ext = imageKindFromBytes(buffer);
    if (!ext) {
      return { error: "Envie fotos do trator em JPG, PNG, WEBP ou GIF." };
    }
    const sizeCheck = await assertListingPhotoSize(buffer);
    if ("error" in sizeCheck) {
      return { error: sizeCheck.error };
    }
    const hash = await hashImageBytes(buffer);

    if (hashesInBatch.has(hash)) {
      return {
        error: `A foto "${file.name}" está repetida neste anúncio. Envie fotos diferentes.`,
      };
    }
    hashesInBatch.add(hash);
    prepared.push({ buffer, hash, tipo: LISTING_MEDIA_ANUNCIO, ext });
  }

  const duplicated = await prisma.tractorImage.findFirst({
    where: {
      content_hash: { in: [...hashesInBatch] },
      ...(exceptTractorId ? { tractor_id: { not: exceptTractorId } } : {}),
    },
    select: { id: true },
  });
  if (duplicated) {
    return { error: DUPLICATE_PHOTO_ERROR };
  }

  return { prepared };
}

async function removeUploadUrls(urls: string[]) {
  const all = urls.flatMap((url) => listingCompanionUrls(url));
  for (const url of all) {
    for (const filePath of resolveUploadCandidates(url)) {
      await unlink(filePath).catch(() => undefined);
    }
  }
}

async function writePreparedPhotos(
  tractorId: string,
  prepared: { buffer: Buffer; hash: string; tipo: string; ext: string }[]
) {
  const saved: { image_url: string; hash: string; tipo: string }[] = [];
  try {
    for (const [index, item] of prepared.entries()) {
      const optimized = await optimizeListingPhoto(item.buffer);
      const baseName = `${tractorId}-${Date.now()}-${index}`;
      const image_url = await saveUploadBuffer(optimized.display, `${baseName}.${optimized.ext}`);
      await saveUploadBuffer(optimized.thumb, `${baseName}.thumb.${optimized.ext}`);
      saved.push({ image_url, hash: item.hash, tipo: item.tipo });
    }
    return saved;
  } catch (error) {
    await removeUploadUrls(saved.map((item) => item.image_url));
    throw error;
  }
}

async function savePreparedImages(
  tractorId: string,
  prepared: { buffer: Buffer; hash: string; tipo: string; ext: string }[]
) {
  const saved: string[] = [];
  try {
    for (const [index, item] of prepared.entries()) {
      const optimized = await optimizeListingPhoto(item.buffer);
      const baseName = `${tractorId}-${Date.now()}-${index}`;
      const image_url = await saveUploadBuffer(optimized.display, `${baseName}.${optimized.ext}`);
      saved.push(image_url);
      await saveUploadBuffer(optimized.thumb, `${baseName}.thumb.${optimized.ext}`);

      await prisma.tractorImage.create({
        data: {
          tractor_id: tractorId,
          image_url,
          content_hash: item.hash,
          tipo: item.tipo,
        },
      });
    }
  } catch (error) {
    await removeUploadUrls(saved);
    throw error;
  }
}

export async function attachTractorVideo(tractorId: string, formData: FormData) {
  const session = await getSession();
  if (!session) {
    return { error: "Entre na sua conta para continuar." };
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

  return { success: true };
}

export async function createTractor(
  formData: FormData
): Promise<{ error: string } | { success: true; id: string }> {
  const session = await getSession();
  if (!session) {
    return { error: "Entre na sua conta para anunciar um trator." };
  }

  const titulo = plainLine(String(formData.get("titulo") || ""), 120);
  const preco = parseFloat(formData.get("preco") as string);
  const model_id = formData.get("model_id") as string;
  const horas_uso = parseInt(formData.get("horas_uso") as string, 10);
  const ano_fabricacao = parseInt(formData.get("ano_fabricacao") as string, 10);
  const descricao = plainBlock(String(formData.get("descricao") || ""), 4000);
  const tipo_servico_id = formData.get("tipo_servico_id") as string;
  const aceitouTermos = formData.get("aceite_termos") === "on";

  const listingPhotos = collectImageFiles(formData, "fotos");

  if (!aceitouTermos) {
    return { error: "Aceite os termos do anúncio para publicar." };
  }

  if (
    !titulo ||
    !model_id ||
    isNaN(preco) ||
    isNaN(horas_uso) ||
    isNaN(ano_fabricacao) ||
    ano_fabricacao < 1800 ||
    ano_fabricacao > 2030 ||
    !descricao ||
    !tipo_servico_id ||
    !(preco > 0) ||
    preco > 100_000_000 ||
    !Number.isInteger(horas_uso) ||
    horas_uso < 0 ||
    horas_uso > 1_000_000
  ) {
    return { error: "Preencha todos os campos obrigatórios corretamente." };
  }

  const modelo = await requireActiveModel(model_id);
  if (modelo.error) return { error: modelo.error };

  if (
    await sameSpecsAlreadyPublished(session.userId, model_id, {
      ano_fabricacao,
      horas_uso,
    })
  ) {
    return { error: SPECS_IGUAIS };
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

  if (listingPhotos.length < 2) {
    return { error: "É obrigatório enviar no mínimo 2 fotos do trator." };
  }

  const listingPrepared = await prepareImageUploads(listingPhotos);
  if ("error" in listingPrepared) return listingPrepared;

  const tractor = await prisma.tractor.create({
    data: {
      user_id: session.userId,
      model_id,
      cidade_id: local.cidade.id,
      tipo_servico_id,
      titulo,
      preco,
      horas_uso,
      ano_fabricacao,
      descricao,
    },
  });

  try {
    await savePreparedImages(tractor.id, listingPrepared.prepared);
  } catch (error) {
    await prisma.tractor.delete({ where: { id: tractor.id } }).catch(() => undefined);

    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return { error: DUPLICATE_PHOTO_ERROR };
    }

    console.error("[uaishop] salvar fotos do anúncio", error);
    return {
      error: "Não foi possível salvar as fotos do anúncio. Tente novamente.",
    };
  }

  refreshHomePublicCache();
  revalidatePath("/");
  revalidatePath("/tratores");
  revalidatePath("/anuncios");
  return { success: true, id: tractor.id };
}

export async function checkTractorPhoto(formData: FormData) {
  const session = await getSession();
  if (!session) {
    return { ok: false as const, error: "Entre na sua conta para continuar." };
  }

  const hash = String(formData.get("hash") || "");
  if (!/^[a-f0-9]{64}$/i.test(hash)) {
    return { ok: false as const, error: "Não foi possível verificar a foto." };
  }
  const exceptId = String(formData.get("except_id") || "");

  const ownListing = exceptId
    ? await prisma.tractor.findFirst({
        where: { id: exceptId, user_id: session.userId },
        select: { id: true },
      })
    : null;

  const duplicated = await prisma.tractorImage.findFirst({
    where: {
      content_hash: hash,
      ...(ownListing ? { tractor_id: { not: ownListing.id } } : {}),
    },
  });
  if (duplicated) {
    return {
      ok: false as const,
      error: "Esta foto já foi usada em outro anúncio. Envie fotos originais.",
    };
  }

  return { ok: true as const, hash };
}

export async function updateTractor(
  formData: FormData
): Promise<{ error: string } | { success: true }> {
  const session = await getSession();
  if (!session) {
    return { error: "Entre na sua conta para continuar." };
  }

  const id = formData.get("id") as string;
  const titulo = plainLine(String(formData.get("titulo") || ""), 120);
  const preco = parseFloat(formData.get("preco") as string);
  const model_id = formData.get("model_id") as string;
  const horas_uso = parseInt(formData.get("horas_uso") as string, 10);
  const ano_fabricacao = parseInt(formData.get("ano_fabricacao") as string, 10);
  const descricao = plainBlock(String(formData.get("descricao") || ""), 4000);
  const tipo_servico_id = formData.get("tipo_servico_id") as string;

  if (
    !id ||
    !titulo ||
    !model_id ||
    isNaN(preco) ||
    isNaN(horas_uso) ||
    isNaN(ano_fabricacao) ||
    ano_fabricacao < 1800 ||
    ano_fabricacao > 2030 ||
    !descricao ||
    !tipo_servico_id ||
    !(preco > 0) ||
    preco > 100_000_000 ||
    !Number.isInteger(horas_uso) ||
    horas_uso < 0 ||
    horas_uso > 1_000_000
  ) {
    return { error: "Preencha todos os campos obrigatórios corretamente." };
  }

  const existing = await prisma.tractor.findUnique({ where: { id } });
  if (!existing || existing.user_id !== session.userId) {
    return { error: "Anúncio não encontrado ou sem permissão." };
  }

  if (model_id !== existing.model_id) {
    const modelo = await requireActiveModel(model_id);
    if (modelo.error) return { error: modelo.error };
  } else {
    const mesmo = await prisma.model.findUnique({
      where: { id: model_id },
      select: { id: true },
    });
    if (!mesmo) return { error: "Selecione uma marca e um modelo ativos." };
  }

  if (
    existing.is_active &&
    (await sameSpecsAlreadyPublished(
      session.userId,
      model_id,
      { ano_fabricacao, horas_uso },
      existing.id
    ))
  ) {
    return { error: SPECS_IGUAIS };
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

  const oldPrice = existing.preco;
  const removerVideos = formData.getAll("remover_video").map(String).filter(Boolean);
  const listingPhotos = collectImageFiles(formData, "fotos");
  if (listingPhotos.length === 1) {
    return { error: "Envie no mínimo 2 fotos para substituir as atuais." };
  }
  const listingPrepared =
    listingPhotos.length >= 2
      ? await prepareImageUploads(listingPhotos, existing.id)
      : null;
  if (listingPrepared && "error" in listingPrepared) return listingPrepared;

  let writtenPhotos: { image_url: string; hash: string; tipo: string }[] | null = null;
  if (listingPrepared && "prepared" in listingPrepared) {
    try {
      writtenPhotos = await writePreparedPhotos(id, listingPrepared.prepared);
    } catch (error) {
      console.error("[uaishop] gravar fotos novas do anúncio", error);
      return { error: "Não foi possível substituir as fotos. Tente novamente." };
    }
  }
  const previousPhotos = writtenPhotos
    ? await prisma.tractorImage.findMany({
        where: { tractor_id: id },
        select: { image_url: true },
      })
    : [];
  const videosRemovidos =
    removerVideos.length > 0
      ? await prisma.tractorVideo.findMany({
          where: { tractor_id: id, id: { in: removerVideos } },
          select: { video_url: true },
        })
      : [];

  try {
    await prisma.$transaction([
      prisma.tractor.update({
        where: { id },
        data: {
          titulo,
          preco,
          // Selo público nos cards: guarda o preço antigo só quando baixa.
          preco_anterior: preco < oldPrice ? oldPrice : null,
          model_id,
          horas_uso,
          ano_fabricacao,
          cidade_id: local.cidade.id,
          tipo_servico_id,
          descricao,
          historico_manutencao: null,
        },
      }),
      ...(removerVideos.length > 0
        ? [
            prisma.tractorVideo.deleteMany({
              where: { tractor_id: id, id: { in: removerVideos } },
            }),
          ]
        : []),
      ...(writtenPhotos
        ? [
            prisma.tractorImage.deleteMany({ where: { tractor_id: id } }),
            prisma.tractorImage.createMany({
              data: writtenPhotos.map((item) => ({
                tractor_id: id,
                image_url: item.image_url,
                content_hash: item.hash,
                tipo: item.tipo,
              })),
            }),
          ]
        : []),
    ]);
  } catch (error) {
    if (writtenPhotos) {
      await removeUploadUrls(writtenPhotos.map((item) => item.image_url));
    }
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return { error: DUPLICATE_PHOTO_ERROR };
    }
    console.error("[uaishop] atualizar anúncio", error);
    return { error: "Não foi possível salvar o anúncio. Tente novamente." };
  }

  await removeUploadUrls(videosRemovidos.map((video) => video.video_url));
  await removeUploadUrls(previousPhotos.map((item) => item.image_url));
  try {
    await notifyPriceDropForTractor(id, oldPrice, preco, titulo);
  } catch (error) {
    console.error("[uaishop] avisar queda de preço", error);
  }

  refreshHomePublicCache();
  revalidatePath("/");
  revalidatePath("/tratores");
  revalidatePath("/anuncios");
  revalidatePath(`/anuncios/${id}`);
  revalidatePath("/favoritos");
  return { success: true };
}

export async function toggleTractorActive(tractorId: string) {
  const session = await getSession();
  if (!session) {
    return { error: "Entre na sua conta para continuar." };
  }

  const existing = await prisma.tractor.findUnique({ where: { id: tractorId } });
  if (!existing || existing.user_id !== session.userId) {
    return { error: "Anúncio não encontrado ou sem permissão." };
  }

  if (!existing.is_active) {
    const modelo = await requireActiveModel(existing.model_id);
    if ("error" in modelo) {
      return { error: "Este anúncio usa uma marca ou um modelo desativado." };
    }
    if (
      await sameSpecsAlreadyPublished(
        session.userId,
        existing.model_id,
        {
          ano_fabricacao: existing.ano_fabricacao,
          horas_uso: existing.horas_uso,
        },
        existing.id
      )
    ) {
      return { error: SPECS_IGUAIS };
    }
  }

  await prisma.tractor.update({
    where: { id: tractorId },
    data: { is_active: !existing.is_active },
  });

  refreshHomePublicCache();
  revalidatePath("/");
  revalidatePath("/tratores");
  revalidatePath("/anuncios");
  revalidatePath(`/anuncios/${tractorId}`);
  return { success: true, is_active: !existing.is_active };
}
