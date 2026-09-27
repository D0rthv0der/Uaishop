import { mkdir, writeFile } from "fs/promises";
import path from "path";

export function uploadsRoot() {
  return process.env.UPLOAD_DIR || path.join(process.cwd(), "data", "uploads");
}

export function publicUploadUrl(fileName: string, folder?: string) {
  return folder ? `/uploads/${folder}/${fileName}` : `/uploads/${fileName}`;
}

export function resolveUploadCandidates(urlOrRelative: string) {
  const relative = urlOrRelative
    .replace(/^\/uploads\/?/, "")
    .replace(/^\/+/, "")
    .replace(/\\/g, "/");
  if (!relative || relative.includes("..")) return [];

  const roots = [
    path.resolve(uploadsRoot()),
    path.resolve(process.cwd(), "public", "uploads"),
  ];

  const out: string[] = [];
  for (const root of roots) {
    const resolved = path.resolve(root, relative);
    if (resolved === root || resolved.startsWith(root + path.sep)) {
      out.push(resolved);
    }
  }
  return out;
}

export async function saveUploadBuffer(
  buffer: Buffer,
  fileName: string,
  folder?: string
) {
  const dir = folder ? path.join(uploadsRoot(), folder) : uploadsRoot();
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, fileName), buffer);
  return publicUploadUrl(fileName, folder);
}

export async function saveUploadFile(
  file: File,
  fileName: string,
  folder?: string
) {
  const dir = folder ? path.join(uploadsRoot(), folder) : uploadsRoot();
  await mkdir(dir, { recursive: true });
  const dest = path.join(dir, fileName);
  const { createWriteStream } = await import("fs");
  const { pipeline } = await import("stream/promises");
  const { Readable } = await import("stream");
  await pipeline(
    Readable.fromWeb(file.stream() as import("stream/web").ReadableStream),
    createWriteStream(dest)
  );
  return publicUploadUrl(fileName, folder);
}
