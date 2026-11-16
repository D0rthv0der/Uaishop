import sharp from "sharp";
import { MIN_LISTING_PHOTO_EDGE } from "@/lib/imageFile";

const DISPLAY_EDGE = 1280;
const THUMB_EDGE = 480;

export { MIN_LISTING_PHOTO_EDGE };

export type OptimizedListingPhoto = {
  display: Buffer;
  thumb: Buffer;
  ext: "webp";
};

export async function assertListingPhotoSize(
  input: Buffer
): Promise<{ error: string } | { ok: true; width: number; height: number }> {
  const meta = await sharp(input, { failOn: "none" }).rotate().metadata();
  const width = meta.width ?? 0;
  const height = meta.height ?? 0;
  if (Math.max(width, height) < MIN_LISTING_PHOTO_EDGE) {
    return {
      error: `A foto está com resolução muito baixa (${width}×${height}). Envie uma imagem com pelo menos ${MIN_LISTING_PHOTO_EDGE} pixels no lado maior.`,
    };
  }
  return { ok: true, width, height };
}

export async function optimizeListingPhoto(input: Buffer): Promise<OptimizedListingPhoto> {
  const base = sharp(input, { failOn: "none" }).rotate();

  const [display, thumb] = await Promise.all([
    base
      .clone()
      .resize({
        width: DISPLAY_EDGE,
        height: DISPLAY_EDGE,
        fit: "inside",
        withoutEnlargement: true,
      })
      .webp({ quality: 78, effort: 4 })
      .toBuffer(),
    base
      .clone()
      .resize({
        width: THUMB_EDGE,
        height: THUMB_EDGE,
        fit: "inside",
        withoutEnlargement: true,
      })
      .webp({ quality: 52, effort: 4 })
      .toBuffer(),
  ]);

  return { display, thumb, ext: "webp" };
}
