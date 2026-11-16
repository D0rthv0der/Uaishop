import { createCipheriv, createDecipheriv, createHash, randomBytes } from "crypto";
import { mkdir, readFile, stat, writeFile } from "fs/promises";
import path from "path";

const SEAL_MAGIC = Buffer.from("UAI1");

/** Cache em memória do plaintext (thumbs/fotos) — evita AES a cada request. */
const PLAIN_CACHE_MAX = 240;
const PLAIN_CACHE_TTL_MS = 5 * 60_000;
const PLAIN_CACHE_MAX_BYTES = 512 * 1024;
const plainCache = new Map<
  string,
  { data: Buffer; until: number; mtimeMs: number }
>();

function uploadKey() {
  const secret = process.env.UPLOAD_KEY;
  if (!secret || secret.length < 16) {
    throw new Error("UPLOAD_KEY ausente.");
  }
  return createHash("sha256").update(secret).digest();
}

export function sealBytes(buffer: Buffer) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", uploadKey(), iv);
  const encrypted = Buffer.concat([cipher.update(buffer), cipher.final()]);
  return Buffer.concat([SEAL_MAGIC, iv, cipher.getAuthTag(), encrypted]);
}

export function openBytes(data: Buffer) {
  if (data.length < 32 || !data.subarray(0, 4).equals(SEAL_MAGIC)) return data;
  const iv = data.subarray(4, 16);
  const tag = data.subarray(16, 32);
  const encrypted = data.subarray(32);
  const decipher = createDecipheriv("aes-256-gcm", uploadKey(), iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(encrypted), decipher.final()]);
}

function rememberPlain(filePath: string, data: Buffer, mtimeMs: number) {
  if (data.length > PLAIN_CACHE_MAX_BYTES) return;
  if (plainCache.size >= PLAIN_CACHE_MAX) {
    const oldest = plainCache.keys().next().value;
    if (oldest) plainCache.delete(oldest);
  }
  plainCache.set(filePath, {
    data,
    mtimeMs,
    until: Date.now() + PLAIN_CACHE_TTL_MS,
  });
}

/** Lê upload do disco; descriptografa só se selado; cacheia plaintext pequeno. */
export async function readOpenUploadFile(filePath: string) {
  const info = await stat(filePath);
  const hit = plainCache.get(filePath);
  if (hit && hit.mtimeMs === info.mtimeMs && hit.until > Date.now()) {
    return hit.data;
  }
  const raw = await readFile(filePath);
  const data = openBytes(raw);
  rememberPlain(filePath, data, info.mtimeMs);
  return data;
}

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

function storedFileName(fileName: string) {
  if (!fileName || /[\\/]/.test(fileName) || fileName.includes("..")) {
    throw new Error("Nome de arquivo inválido.");
  }
  return fileName;
}

export async function saveUploadBuffer(
  buffer: Buffer,
  fileName: string,
  folder?: string
) {
  const name = storedFileName(fileName);
  const dir = folder ? path.join(uploadsRoot(), folder) : uploadsRoot();
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, name), sealBytes(buffer));
  return publicUploadUrl(name, folder);
}

export async function saveUploadFile(
  file: File,
  fileName: string,
  folder?: string
) {
  const name = storedFileName(fileName);
  const dir = folder ? path.join(uploadsRoot(), folder) : uploadsRoot();
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, name), sealBytes(Buffer.from(await file.arrayBuffer())));
  return publicUploadUrl(name, folder);
}
