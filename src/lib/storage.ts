import { mkdir, writeFile } from "fs/promises";
import path from "path";

export function uploadsRoot() {
  return process.env.UPLOAD_DIR || path.join(process.cwd(), "data", "uploads");
}

export function publicUploadUrl(fileName: string, folder?: string) {
  return folder ? `/uploads/${folder}/${fileName}` : `/uploads/${fileName}`;
}

export function resolveUploadFile(urlOrRelative: string) {
  const relative = urlOrRelative
    .replace(/^\/uploads\/?/, "")
    .replace(/^\/+/, "");
  const root = path.resolve(uploadsRoot());
  const resolved = path.resolve(root, relative);
  if (resolved !== root && !resolved.startsWith(root + path.sep)) {
    return null;
  }
  return resolved;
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
