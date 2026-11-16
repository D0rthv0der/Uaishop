import { stat } from "fs/promises";
import path from "path";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { readOpenUploadFile, resolveUploadCandidates } from "@/lib/storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "private, no-store" };
const PUBLIC_CACHE = {
  "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800",
};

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

/** Cache curto só para mídia pública — evita N queries Prisma por página de lista. */
const aclCache = new Map<string, { until: number }>();
const ACL_TTL_MS = 60_000;
const ACL_CACHE_MAX = 800;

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

function readPublicAclCache(publicPath: string): MediaAccess | null {
  const hit = aclCache.get(publicPath);
  if (!hit) return null;
  if (hit.until < Date.now()) {
    aclCache.delete(publicPath);
    return null;
  }
  return "public";
}

function rememberPublicAcl(publicPath: string) {
  if (aclCache.size >= ACL_CACHE_MAX) {
    const oldest = aclCache.keys().next().value;
    if (oldest) aclCache.delete(oldest);
  }
  aclCache.set(publicPath, { until: Date.now() + ACL_TTL_MS });
}

const tractorAccessSelect = {
  is_active: true,
  user_id: true,
  user: { select: { is_active: true } },
  model: { select: { is_active: true, brand: { select: { is_active: true } } } },
} as const;

async function listingMediaAccess(publicPath: string): Promise<MediaAccess> {
  const cached = readPublicAclCache(publicPath);
  if (cached) return cached;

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
      rememberPublicAcl(publicPath);
      return "public";
    }
    if (!tractor.user.is_active) return "hidden";
    if (tractor.is_active && tractor.model.is_active && tractor.model.brand.is_active) {
      rememberPublicAcl(publicPath);
      return "public";
    }
    const session = await getSession();
    return session?.userId === tractor.user_id ? "owner" : "hidden";
  } catch {
    return "public";
  }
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
