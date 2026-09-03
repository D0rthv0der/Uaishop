import { saveUploadBuffer } from "@/lib/storage";

export async function uploadImage(file: File, folder: string) {
  if (!file || file.size === 0) return { url: null };

  const bytes = await file.arrayBuffer();
  const buffer = Buffer.from(bytes);

  const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
  const ext = file.name.split(".").pop() || "jpg";
  const filename = `${uniqueSuffix}.${ext}`;
  const url = await saveUploadBuffer(buffer, filename, folder);

  return { url };
}
