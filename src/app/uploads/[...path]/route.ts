import { readFile, stat } from "fs/promises";
import path from "path";
import { openBytes, resolveUploadCandidates } from "@/lib/storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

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

export async function GET(
  _request: Request,
  context: { params: Promise<{ path: string[] }> }
) {
  const { path: segments } = await context.params;
  const relative = (segments ?? []).join("/");
  const candidates = resolveUploadCandidates(relative);

  if (candidates.length === 0) {
    return new Response("Não encontrado", { status: 404 });
  }

  for (const filePath of candidates) {
    try {
      await stat(filePath);
      const data = openBytes(await readFile(filePath));
      const ext = path.extname(filePath).toLowerCase();
      return new Response(new Uint8Array(data), {
        headers: {
          "Content-Type": MIME[ext] || "application/octet-stream",
          "Cache-Control": "public, max-age=86400",
        },
      });
    } catch {
      continue;
    }
  }

  return new Response("Não encontrado", { status: 404 });
}
