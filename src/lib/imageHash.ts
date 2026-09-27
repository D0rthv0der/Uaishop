export async function hashImageBytes(bytes: ArrayBuffer | Uint8Array): Promise<string> {
  const buffer: ArrayBuffer =
    bytes instanceof ArrayBuffer
      ? bytes
      : (bytes.buffer.slice(
          bytes.byteOffset,
          bytes.byteOffset + bytes.byteLength
        ) as ArrayBuffer);
  const digest = await crypto.subtle.digest("SHA-256", buffer);
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

export async function hashImageFile(file: File): Promise<string> {
  return hashImageBytes(await file.arrayBuffer());
}
