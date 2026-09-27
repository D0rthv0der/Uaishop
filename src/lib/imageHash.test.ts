import { describe, expect, it } from "vitest";
import { hashImageBytes, hashImageFile } from "@/lib/imageHash";

function hex(buffer: ArrayBuffer) {
  return Array.from(new Uint8Array(buffer))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

describe("hashImageBytes", () => {
  it("gera o SHA-256 conhecido de abc", async () => {
    const hash = await hashImageBytes(new TextEncoder().encode("abc"));
    expect(hash).toBe("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
  });

  it("usa só os bytes da fatia, não o buffer inteiro", async () => {
    const full = new Uint8Array([9, 1, 2, 3, 9]);
    const view = full.subarray(1, 4);
    const hash = await hashImageBytes(view);
    const esperado = hex(await crypto.subtle.digest("SHA-256", Uint8Array.from([1, 2, 3])));
    const bufferInteiro = hex(await crypto.subtle.digest("SHA-256", full));
    expect(hash).toBe(esperado);
    expect(hash).not.toBe(bufferInteiro);
  });

  it("aceita o arquivo pela mesma função", async () => {
    const file = new File([new TextEncoder().encode("abc")], "foto.jpg", {
      type: "image/jpeg",
    });
    expect(await hashImageFile(file)).toBe(await hashImageBytes(await file.arrayBuffer()));
  });
});
