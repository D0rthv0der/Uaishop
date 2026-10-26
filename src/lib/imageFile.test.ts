import { describe, expect, it } from "vitest";
import { imageKindFromBytes, readCheckedImage } from "@/lib/imageFile";

function bytesOf(start: number[]) {
  const bytes = new Uint8Array(16);
  start.forEach((value, index) => {
    bytes[index] = value;
  });
  return bytes;
}

describe("imagem enviada", () => {
  it("reconhece jpg, png, gif e webp pelos bytes", () => {
    expect(imageKindFromBytes(bytesOf([0xff, 0xd8, 0xff]))).toBe("jpg");
    expect(imageKindFromBytes(bytesOf([0x89, 0x50, 0x4e, 0x47]))).toBe("png");
    expect(imageKindFromBytes(bytesOf([0x47, 0x49, 0x46, 0x38, 0x39, 0x61]))).toBe("gif");
    const webp = bytesOf([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50]);
    expect(imageKindFromBytes(webp)).toBe("webp");
    expect(imageKindFromBytes(bytesOf([0x3c, 0x68, 0x74, 0x6d]))).toBeNull();
  });

  it("recusa arquivo grande ou que não é imagem", async () => {
    const grande = new File([new Uint8Array(5)], "foto.jpg", { type: "image/jpeg" });
    Object.defineProperty(grande, "size", { value: 3 * 1024 * 1024 });
    expect(await readCheckedImage(grande, 2 * 1024 * 1024)).toEqual({
      error: "A imagem deve ter no máximo 2 MB.",
    });

    const html = new File([new TextEncoder().encode("<html></html>")], "foto.jpg", {
      type: "image/jpeg",
    });
    expect(await readCheckedImage(html, 2 * 1024 * 1024)).toEqual({
      error: "Envie a imagem em JPG, PNG, WEBP ou GIF.",
    });
  });
});
