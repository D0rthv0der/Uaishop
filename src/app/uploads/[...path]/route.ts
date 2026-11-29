import { stat } from "fs/promises";
import path from "path";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { readOpenUploadFile, resolveUploadCandidates } from "@/lib/storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "private, no-store" };
const PUBLIC_CACHE = { "Cache-Control": "public, no-cache" };

const MIME: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".mov": "video/quicktime",
};

const IMAGE_EXTS = new Set([".jpg", ".jpeg", ".png", ".webp", ".gif"]);
const VIDEO_EXTS = new Set([".mp4", ".webm", ".mov"]);

type MediaAccess = "public" | "owner" | "hidden";

function mediaLookupPaths(publicPath: string) {
  const paths = [publicPath];
  // Miniatura .thumb.webp aponta para a foto principal no banco.
  if (/\.thumb\.webp$/i.test(publicPath)) {
    const base = publicPath.replace(/\.thumb\.webp$/i, "");
    for (const ext of [".webp", ".jpg", ".jpeg", ".png", ".gif"]) {
      paths.push(`${base}${ext}`);
    }
  }
  return paths;
}

function thumbFallbackRelatives(relative: string) {
  if (!/\.thumb\.webp$/i.test(relative)) return [];
  const base = relative.replace(/\.thumb\.webp$/i, "");
  return [".webp", ".jpg", ".jpeg", ".png", ".gif"].map((ext) => `${base}${ext}`);
}

function isVideoPath(publicPath: string) {
  const ext = path.extname(publicPath.replace(/\.thumb\.webp$/i, "")).toLowerCase();
  if (/\.thumb\.webp$/i.test(publicPath)) return false;
  return VIDEO_EXTS.has(ext);
}

function isImagePath(publicPath: string) {
  if (/\.thumb\.webp$/i.test(publicPath)) return true;
  const ext = path.extname(publicPath).toLowerCase();
  return IMAGE_EXTS.has(ext);
}

const tractorAccessSelect = {
  is_active: true,
  user_id: true,
  user: { select: { is_active: true } },
  model: { select: { is_active: true, brand: { select: { is_active: true } } } },
} as const;

async function listingMediaAccess(publicPath: string): Promise<MediaAccess> {
  try {
    const paths = mediaLookupPaths(publicPath);
    let tractor:
      | {
          is_active: boolean;
          user_id: string;
          user: { is_active: boolean };
          model: { is_active: boolean; brand: { is_active: boolean } };
        }
      | null
      | undefined;

    const lookImage = !isVideoPath(publicPath);
    const lookVideo = !isImagePath(publicPath) || isVideoPath(publicPath);

    if (lookImage) {
      const image = await prisma.tractorImage.findFirst({
        where: { image_url: { in: paths } },
        select: { tractor: { select: tractorAccessSelect } },
      });
      tractor = image?.tractor;
    }

    if (!tractor && lookVideo) {
      const video = await prisma.tractorVideo.findFirst({
        where: { video_url: { in: paths } },
        select: { tractor: { select: tractorAccessSelect } },
      });
      tractor = video?.tractor;
    }

    if (!tractor) {
      return registeredAssetAccess(paths);
    }
    if (!tractor.user.is_active) return "hidden";
    if (tractor.is_active && tractor.model.is_active && tractor.model.brand.is_active) {
      return "public";
    }
    const session = await getSession();
    return session?.userId === tractor.user_id ? "owner" : "hidden";
  } catch {
    return "hidden";
  }
}

/** Logo de marca ativa é público. Foto de perfil só entra com sessão. O resto fica fechado. */
async function registeredAssetAccess(paths: string[]): Promise<MediaAccess> {
  const [brand, user] = await Promise.all([
    prisma.brand.findFirst({
      where: { logo_url: { in: paths } },
      select: { is_active: true },
    }),
    prisma.user.findFirst({
      where: { foto_perfil: { in: paths } },
      select: { id: true, is_active: true },
    }),
  ]);

  if (brand?.is_active) return "public";

  const session = await getSession();
  if (brand && session?.isAdmin) return "owner";
  if (!user || !session) return "hidden";
  if (!user.is_active && session.userId !== user.id && !session.isAdmin) return "hidden";
  return "owner";
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ path: string[] }> }
) {
  const { path: segments } = await context.params;
  const relative = (segments ?? []).join("/");
  const access = await listingMediaAccess(`/uploads/${relative}`);
  if (access === "hidden") {
    return new Response("Não encontrado", { status: 404, headers: NO_STORE });
  }
  const relatives = [relative, ...thumbFallbackRelatives(relative)];
  const candidates = relatives.flatMap((item) => resolveUploadCandidates(item));

  if (candidates.length === 0) {
    return new Response("Não encontrado", { status: 404, headers: NO_STORE });
  }

  const cacheHeaders = access === "owner" ? NO_STORE : PUBLIC_CACHE;

  for (const filePath of candidates) {
    try {
      await stat(filePath);
      const data = await readOpenUploadFile(filePath);
      const ext = path.extname(filePath).toLowerCase();
      const type = MIME[ext];
      if (!type) continue;
      return new Response(new Uint8Array(data), {
        headers: {
          "Content-Type": type,
          "X-Content-Type-Options": "nosniff",
          ...cacheHeaders,
        },
      });
    } catch {
      continue;
    }
  }

  return new Response("Não encontrado", { status: 404, headers: NO_STORE });
}
