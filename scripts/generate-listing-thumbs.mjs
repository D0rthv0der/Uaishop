/**
 * Gera .thumb.webp para fotos de anúncio que ainda não têm miniatura.
 * Uso no container: node scripts/generate-listing-thumbs.mjs
 */
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "crypto";
import { readdir, readFile, writeFile, access } from "fs/promises";
import path from "path";
import sharp from "sharp";

const SEAL_MAGIC = Buffer.from("UAI1");
const root = process.env.UPLOAD_DIR || path.join(process.cwd(), "data", "uploads");

function uploadKey() {
  const secret = process.env.UPLOAD_KEY;
  if (!secret || secret.length < 16) throw new Error("UPLOAD_KEY ausente.");
  return createHash("sha256").update(secret).digest();
}

function openBytes(data) {
  if (data.length < 32 || !data.subarray(0, 4).equals(SEAL_MAGIC)) return data;
  const iv = data.subarray(4, 16);
  const tag = data.subarray(16, 32);
  const encrypted = data.subarray(32);
  const decipher = createDecipheriv("aes-256-gcm", uploadKey(), iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(encrypted), decipher.final()]);
}

function sealBytes(buffer) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", uploadKey(), iv);
  const encrypted = Buffer.concat([cipher.update(buffer), cipher.final()]);
  return Buffer.concat([SEAL_MAGIC, iv, cipher.getAuthTag(), encrypted]);
}

async function exists(file) {
  try {
    await access(file);
    return true;
  } catch {
    return false;
  }
}

const files = (await readdir(root)).filter(
  (name) =>
    /\.(jpe?g|png|webp|gif)$/i.test(name) &&
    !name.includes(".thumb.") &&
    !name.startsWith(".")
);

let done = 0;
let skipped = 0;
for (const name of files) {
  const base = name.replace(/\.[^.]+$/, "");
  const thumbPath = path.join(root, `${base}.thumb.webp`);
  if (await exists(thumbPath)) continue;

  try {
    const raw = openBytes(await readFile(path.join(root, name)));
    const thumb = await sharp(raw, { failOn: "none" })
      .rotate()
      .resize({ width: 480, height: 480, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 52, effort: 4 })
      .toBuffer();
    await writeFile(thumbPath, sealBytes(thumb));
    done += 1;
    console.log(`ok ${name} → ${base}.thumb.webp`);
  } catch (error) {
    skipped += 1;
    console.warn(`pulou ${name}: ${error instanceof Error ? error.message : error}`);
  }
}

console.log(`Miniaturas geradas: ${done}`);
if (skipped) console.log(`Arquivos ignorados: ${skipped}`);
