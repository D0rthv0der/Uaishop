import { readFile, stat } from "fs/promises";
import path from "path";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { openBytes, resolveUploadCandidates } from "@/lib/storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "private, no-store" };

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

async function listingMediaAccess(publicPath: string) {
  try {
    const image = await prisma.tractorImage.findFirst({
      where: { image_url: publicPath },
      select: {
        tractor: {
          select: {
            is_active: true,
            user_id: true,
            user: { select: { is_active: true } },
            model: { select: { is_active: true, brand: { select: { is_active: true } } } },
          },
        },
      },
    });
    const video = image
      ? null
      : await prisma.tractorVideo.findFirst({
          where: { video_url: publicPath },
          select: {
            tractor: {
              select: {
                is_active: true,
                user_id: true,
                user: { select: { is_active: true } },
                model: { select: { is_active: true, brand: { select: { is_active: true } } } },
              },
            },
          },
        });
    const tractor = image?.tractor ?? video?.tractor;
    if (!tractor) return "public" as const;
    if (!tractor.user.is_active) return "hidden" as const;
    if (tractor.is_active && tractor.model.is_active && tractor.model.brand.is_active) {
      return "public" as const;
    }
    const session = await getSession();
    return session?.userId === tractor.user_id ? ("owner" as const) : ("hidden" as const);
  } catch {
    return "public" as const;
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
  const candidates = resolveUploadCandidates(relative);

  if (candidates.length === 0) {
    return new Response("Não encontrado", { status: 404, headers: NO_STORE });
  }

  for (const filePath of candidates) {
    try {
      await stat(filePath);
      const data = openBytes(await readFile(filePath));
      const ext = path.extname(filePath).toLowerCase();
      const type = MIME[ext];
      if (!type) continue;
      return new Response(new Uint8Array(data), {
        headers: {
          "Content-Type": type,
          "X-Content-Type-Options": "nosniff",
          ...NO_STORE,
        },
      });
    } catch {
      continue;
    }
  }

  return new Response("Não encontrado", { status: 404, headers: NO_STORE });
}
