export const MAX_VIDEO_BYTES = 60 * 1024 * 1024;
export const ALLOWED_VIDEO_TYPES = ["video/mp4", "video/webm", "video/quicktime"];

export type VideoPlayback =
  | { type: "youtube"; src: string }
  | { type: "vimeo"; src: string }
  | { type: "file"; src: string };

export function parseExternalVideoUrl(
  raw: string
): { url: string } | { error: string } {
  let value = raw.trim();
  if (!value) return { error: "Informe o link do vídeo." };
  if (!/^https?:\/\//i.test(value)) {
    value = `https://${value}`;
  }

  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    return { error: "O link do vídeo não é válido." };
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return { error: "Use um link http ou https." };
  }

  const host = parsed.hostname.replace(/^www\./, "").toLowerCase();
  const youtube =
    host === "youtube.com" ||
    host === "m.youtube.com" ||
    host === "youtu.be" ||
    host === "youtube-nocookie.com";
  const vimeo = host === "vimeo.com" || host === "player.vimeo.com";
  const direct = /\.(mp4|webm|mov)(\?.*)?$/i.test(parsed.pathname);

  if (!youtube && !vimeo && !direct) {
    return {
      error:
        "Use um link do YouTube, Vimeo ou um arquivo .mp4/.webm público.",
    };
  }

  return { url: value };
}

export function validateVideoFile(file: File): { error: string } | { ok: true } {
  if (!ALLOWED_VIDEO_TYPES.includes(file.type) && !/\.(mp4|webm|mov)$/i.test(file.name)) {
    return { error: "O vídeo deve ser MP4, WEBM ou MOV." };
  }
  if (file.size > MAX_VIDEO_BYTES) {
    return { error: "O vídeo pode ter no máximo 60 MB." };
  }
  return { ok: true };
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
