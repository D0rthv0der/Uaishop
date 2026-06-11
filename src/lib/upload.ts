import fs from "fs/promises";
import path from "path";

export async function uploadImage(file: File, folder: string) {
  if (!file || file.size === 0) return { url: null };

  const bytes = await file.arrayBuffer();
  const buffer = Buffer.from(bytes);

  const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
  const ext = file.name.split('.').pop() || 'jpg';
  const filename = `${uniqueSuffix}.${ext}`;
  
  const publicDir = path.join(process.cwd(), "public", "uploads", folder);
  await fs.mkdir(publicDir, { recursive: true });
  
  const filepath = path.join(publicDir, filename);
  await fs.writeFile(filepath, buffer);
  
  return { url: `/uploads/${folder}/${filename}` };
}
