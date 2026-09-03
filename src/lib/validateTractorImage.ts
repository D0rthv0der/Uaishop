import { randomUUID } from "crypto";
import { unlink, writeFile } from "fs/promises";
import os from "os";
import path from "path";

export type TractorImageCheck = { ok: true } | { ok: false; error: string };

const ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/pjpeg",
  "image/png",
  "image/x-png",
  "image/webp",
  "image/gif",
]);

const POSITIVE_LABELS = [
  "an agricultural tractor",
  "a farm tractor in a field or yard",
  "heavy agricultural machinery such as a combine harvester",
] as const;

const NEGATIVE_LABELS = [
  "a photo that does not show a tractor or farm machine",
  "a person, selfie, animal or household object",
  "a car, motorcycle or truck that is not a tractor",
  "a screenshot, document or meme",
] as const;

const CANDIDATE_LABELS = [...POSITIVE_LABELS, ...NEGATIVE_LABELS];
const POSITIVE_SET = new Set<string>(POSITIVE_LABELS);

const MIN_POSITIVE_SCORE = 0.32;
const MIN_MARGIN = 0.04;

type ClipClassifier = (
  image: unknown,
  labels: string[]
) => Promise<{ label: string; score: number }[]>;

let classifierPromise: Promise<ClipClassifier> | null = null;

async function getClassifier(): Promise<ClipClassifier> {
  if (!classifierPromise) {
    classifierPromise = (async () => {
      const { pipeline, env } = await import("@xenova/transformers");
      env.allowLocalModels = false;
      env.cacheDir = path.join(process.cwd(), ".cache", "transformers");

      const clf = await pipeline(
        "zero-shot-image-classification",
        "Xenova/clip-vit-base-patch32"
      );

      return clf as unknown as ClipClassifier;
    })().catch((error) => {
      classifierPromise = null;
      throw error;
    });
  }

  return classifierPromise;
}

function extensionFor(file: File): string {
  const type = (file.type || "").toLowerCase();
  if (type.includes("png")) return ".png";
  if (type.includes("webp")) return ".webp";
  if (type.includes("gif")) return ".gif";
  return ".jpg";
}

function isAllowedImage(file: File): boolean {
  const type = (file.type || "").toLowerCase();
  const name = file.name.toLowerCase();

  if (type === "image/svg+xml" || name.endsWith(".svg")) {
    return false;
  }

  if (type && !ALLOWED_TYPES.has(type)) {
    return false;
  }

  return true;
}

export async function validateTractorImage(file: File): Promise<TractorImageCheck> {
  if (!file || file.size === 0) {
    return { ok: false, error: "Arquivo de imagem inválido." };
  }

  if (!isAllowedImage(file)) {
    return {
      ok: false,
      error: "Envie uma foto do trator em JPG, PNG ou WEBP.",
    };
  }

  // CLIP carrega um modelo pesado no Node e trava o site no servidor
  // (túnel Cloudflare). Só liga se ENABLE_CLIP_PHOTO_CHECK=true.
  if (process.env.ENABLE_CLIP_PHOTO_CHECK !== "true") {
    return { ok: true };
  }

  const tmpPath = path.join(
    os.tmpdir(),
    `uaishop-img-${randomUUID()}${extensionFor(file)}`
  );

  try {
    const buffer = Buffer.from(await file.arrayBuffer());
    await writeFile(tmpPath, buffer);

    const [{ RawImage }, classifier] = await Promise.all([
      import("@xenova/transformers"),
      getClassifier(),
    ]);

    const image = await RawImage.read(tmpPath);
    const results = await classifier(image, [...CANDIDATE_LABELS]);
    const ranked = [...results].sort((a, b) => b.score - a.score);

    const bestPositive = ranked
      .filter((item) => POSITIVE_SET.has(item.label))
      .reduce((max, item) => Math.max(max, item.score), 0);
    const bestNegative = ranked
      .filter((item) => !POSITIVE_SET.has(item.label))
      .reduce((max, item) => Math.max(max, item.score), 0);

    if (bestPositive < MIN_POSITIVE_SCORE || bestPositive < bestNegative + MIN_MARGIN) {
      const label = file.name ? `"${file.name}"` : "enviada";
      return {
        ok: false,
        error: `A foto ${label} não parece ser de um trator. Envie imagens nítidas do equipamento.`,
      };
    }

    return { ok: true };
  } catch (error) {
    console.error("Falha ao verificar imagem do trator:", error);
    // Não bloqueia o anúncio se o modelo CLIP falhar (memória/timeout).
    return { ok: true };
  } finally {
    await unlink(tmpPath).catch(() => undefined);
  }
}

export async function validateTractorImages(files: File[]): Promise<TractorImageCheck> {
  const validFiles = files.filter((file) => file && file.size > 0);

  if (validFiles.length === 0) {
    return { ok: false, error: "Envie pelo menos duas fotos do trator." };
  }

  for (const file of validFiles) {
    const result = await validateTractorImage(file);
    if (!result.ok) return result;
  }

  return { ok: true };
}
