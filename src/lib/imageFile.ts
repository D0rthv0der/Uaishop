export const MAX_PROFILE_PHOTO_BYTES = 2 * 1024 * 1024;
export const MAX_LISTING_PHOTO_BYTES = 8 * 1024 * 1024;
/** Lado maior mínimo das fotos de anúncio (evita 250px esticado na galeria). */
export const MIN_LISTING_PHOTO_EDGE = 640;

export type ImageKind = "jpg" | "png" | "webp" | "gif";

export function imageKindFromBytes(bytes: Uint8Array): ImageKind | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "jpg";
  }
  if (
    bytes.length >= 4 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47
  ) {
    return "png";
  }
  if (
    bytes.length >= 6 &&
    bytes[0] === 0x47 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x38
  ) {
    return "gif";
  }
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return "webp";
  }
  return null;
}

export function imageTooLargeMessage(maxBytes: number) {
  return `A imagem deve ter no máximo ${Math.round(maxBytes / (1024 * 1024))} MB.`;
}

export async function readCheckedImage(
  file: File,
  maxBytes: number
): Promise<{ error: string } | { buffer: Buffer; ext: ImageKind }> {
  if (file.size > maxBytes) {
    return { error: imageTooLargeMessage(maxBytes) };
  }
  const buffer = Buffer.from(await file.arrayBuffer());
  const ext = imageKindFromBytes(buffer);
  if (!ext) {
    return { error: "Envie a imagem em JPG, PNG, WEBP ou GIF." };
  }
  return { buffer, ext };
}
