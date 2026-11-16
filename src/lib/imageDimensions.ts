import { MIN_LISTING_PHOTO_EDGE } from "@/lib/imageFile";

/** Checagem no navegador antes de anexar a foto ao anúncio. */
export async function listingPhotoTooSmall(file: File): Promise<string | null> {
  if (!file.type.startsWith("image/") || file.type.includes("gif")) return null;
  try {
    const bitmap = await createImageBitmap(file);
    const longer = Math.max(bitmap.width, bitmap.height);
    const width = bitmap.width;
    const height = bitmap.height;
    bitmap.close();
    if (longer < MIN_LISTING_PHOTO_EDGE) {
      return `A foto "${file.name}" está com resolução muito baixa (${width}×${height}). Envie uma imagem com pelo menos ${MIN_LISTING_PHOTO_EDGE} pixels no lado maior.`;
    }
  } catch {
    return null;
  }
  return null;
}
