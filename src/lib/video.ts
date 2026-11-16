/** Limite menor para subir rápido no celular e carregar melhor nas listagens. */
export const MAX_VIDEO_BYTES = 40 * 1024 * 1024;
export const ALLOWED_VIDEO_TYPES = ["video/mp4", "video/webm", "video/quicktime"];

export type VideoPlayback =
  | { type: "youtube"; src: string }
  | { type: "vimeo"; src: string }
  | { type: "file"; src: string };

function videoKindFromBytes(bytes: Uint8Array): "mp4" | "webm" | "mov" | null {
  if (
    bytes.length >= 4 &&
    bytes[0] === 0x1a &&
    bytes[1] === 0x45 &&
    bytes[2] === 0xdf &&
    bytes[3] === 0xa3
  ) {
    return "webm";
  }

  let offset = 0;
  while (offset + 8 <= bytes.length) {
    const size =
      (bytes[offset] << 24) |
      (bytes[offset + 1] << 16) |
      (bytes[offset + 2] << 8) |
      bytes[offset + 3];
    const type = String.fromCharCode(
      bytes[offset + 4],
      bytes[offset + 5],
      bytes[offset + 6],
      bytes[offset + 7]
    );
    if (type === "ftyp") {
      if (offset + 12 > bytes.length) return null;
      const brand = String.fromCharCode(
        bytes[offset + 8],
        bytes[offset + 9],
        bytes[offset + 10],
        bytes[offset + 11]
      );
      return brand === "qt  " ? "mov" : "mp4";
    }
    if (size < 8 || type === "mdat") return null;
    offset += size;
  }
  return null;
}

export async function validateVideoFile(
  file: File
): Promise<{ error: string } | { ok: true; ext: "mp4" | "webm" | "mov" }> {
  if (!ALLOWED_VIDEO_TYPES.includes(file.type) && !/\.(mp4|webm|mov)$/i.test(file.name)) {
    return { error: "O vídeo deve ser MP4, WEBM ou MOV." };
  }
  if (file.size > MAX_VIDEO_BYTES) {
    return { error: "O vídeo pode ter no máximo 40 MB. Comprima ou envie um trecho mais curto." };
  }
  const header = new Uint8Array(await file.slice(0, 4096).arrayBuffer());
  const ext = videoKindFromBytes(header);
  if (!ext) {
    return { error: "O arquivo não é um vídeo válido. Envie um MP4, WEBM ou MOV de verdade." };
  }
  return { ok: true, ext };
}

function youtubeIdFromUrl(url: URL): string | null {
  const host = url.hostname.replace(/^www\./, "").toLowerCase();
  if (host === "youtu.be") {
    return url.pathname.split("/").filter(Boolean)[0] || null;
  }
  if (host.endsWith("youtube.com") || host === "youtube-nocookie.com") {
    const v = url.searchParams.get("v");
    if (v) return v;
    const parts = url.pathname.split("/").filter(Boolean);
    const embed = parts.indexOf("embed");
    if (embed >= 0) return parts[embed + 1] || null;
    const shorts = parts.indexOf("shorts");
    if (shorts >= 0) return parts[shorts + 1] || null;
  }
  return null;
}

function vimeoIdFromUrl(url: URL): string | null {
  const host = url.hostname.replace(/^www\./, "").toLowerCase();
  if (host === "player.vimeo.com") {
    const parts = url.pathname.split("/").filter(Boolean);
    const video = parts.indexOf("video");
    return video >= 0 ? parts[video + 1] || null : parts.at(-1) || null;
  }
  if (host === "vimeo.com") {
    const parts = url.pathname.split("/").filter(Boolean);
    return parts.find((p) => /^\d+$/.test(p)) || null;
  }
  return null;
}

export function getVideoThumbnail(videoUrl: string): string | null {
  try {
    const parsed = videoUrl.startsWith("/") ? null : new URL(videoUrl);
    if (!parsed) return null;
    const youtubeId = youtubeIdFromUrl(parsed);
    if (youtubeId) {
      return `https://i.ytimg.com/vi/${youtubeId}/hqdefault.jpg`;
    }
  } catch {
    return null;
  }
  return null;
}

export function getVideoPlayback(videoUrl: string): VideoPlayback {
  if (videoUrl.startsWith("/")) {
    return { type: "file", src: videoUrl };
  }

  try {
    const parsed = new URL(videoUrl);
    const youtubeId = youtubeIdFromUrl(parsed);
    if (youtubeId) {
      return {
        type: "youtube",
        src: `https://www.youtube.com/embed/${youtubeId}`,
      };
    }
    const vimeoId = vimeoIdFromUrl(parsed);
    if (vimeoId) {
      return {
        type: "vimeo",
        src: `https://player.vimeo.com/video/${vimeoId}`,
      };
    }
  } catch {
    return { type: "file", src: videoUrl };
  }

  return { type: "file", src: videoUrl };
}
