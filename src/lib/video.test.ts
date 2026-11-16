import { describe, expect, it } from "vitest";
import { MAX_VIDEO_BYTES, getVideoPlayback, getVideoThumbnail, validateVideoFile } from "@/lib/video";

const MP4 = Uint8Array.from([
  0, 0, 0, 20, 0x66, 0x74, 0x79, 0x70, 0x69, 0x73, 0x6f, 0x6d, 0, 0, 0, 0, 0x69, 0x73, 0x6f, 0x6d,
]);
const MOV = Uint8Array.from([
  0, 0, 0, 20, 0x66, 0x74, 0x79, 0x70, 0x71, 0x74, 0x20, 0x20, 0, 0, 0, 0, 0x71, 0x74, 0x20, 0x20,
]);
const WEBM = Uint8Array.from([0x1a, 0x45, 0xdf, 0xa3, 0x01, 0x00, 0x00, 0x00]);

function video(name: string, type: string, bytes: Uint8Array, size = bytes.length) {
  const file = new File([bytes], name, { type });
  Object.defineProperty(file, "size", { value: size });
  return file;
}

describe("validateVideoFile", () => {
  it("aceita mp4, webm e mov e recusa o resto", async () => {
    expect(await validateVideoFile(video("campo.mp4", "video/mp4", MP4))).toEqual({
      ok: true,
      ext: "mp4",
    });
    expect(await validateVideoFile(video("campo.webm", "", WEBM))).toEqual({ ok: true, ext: "webm" });
    expect(await validateVideoFile(video("../../../fora.mp4", "application/octet-stream", MOV))).toEqual({
      ok: true,
      ext: "mov",
    });
    expect(await validateVideoFile(video("campo.gif", "image/gif", MP4))).toEqual({
      error: "O vídeo deve ser MP4, WEBM ou MOV.",
    });
    expect(
      await validateVideoFile(video("virus.mp4", "video/mp4", Uint8Array.from([0x4d, 0x5a, 0x90, 0x00])))
    ).toEqual({
      error: "O arquivo não é um vídeo válido. Envie um MP4, WEBM ou MOV de verdade.",
    });
  });

  it("recusa arquivo acima do limite", async () => {
    expect(
      await validateVideoFile(video("grande.mp4", "video/mp4", MP4, MAX_VIDEO_BYTES + 1))
    ).toEqual({
      error: "O vídeo pode ter no máximo 40 MB. Comprima ou envie um trecho mais curto.",
    });
  });
});

describe("getVideoPlayback e miniatura", () => {
  it("normaliza YouTube e Vimeo", () => {
    expect(getVideoPlayback("https://www.youtube.com/watch?v=abc123")).toEqual({
      type: "youtube",
      src: "https://www.youtube.com/embed/abc123",
    });
    expect(getVideoPlayback("https://youtu.be/abc123")).toEqual({
      type: "youtube",
      src: "https://www.youtube.com/embed/abc123",
    });
    expect(getVideoPlayback("https://www.youtube.com/embed/abc123")).toEqual({
      type: "youtube",
      src: "https://www.youtube.com/embed/abc123",
    });
    expect(getVideoPlayback("https://www.youtube.com/shorts/abc123")).toEqual({
      type: "youtube",
      src: "https://www.youtube.com/embed/abc123",
    });
    expect(getVideoPlayback("https://www.youtube-nocookie.com/embed/abc123")).toEqual({
      type: "youtube",
      src: "https://www.youtube.com/embed/abc123",
    });
    expect(getVideoPlayback("https://vimeo.com/123456")).toEqual({
      type: "vimeo",
      src: "https://player.vimeo.com/video/123456",
    });
    expect(getVideoPlayback("https://player.vimeo.com/video/123456")).toEqual({
      type: "vimeo",
      src: "https://player.vimeo.com/video/123456",
    });
    expect(getVideoPlayback("https://player.vimeo.com/video")).toEqual({
      type: "file",
      src: "https://player.vimeo.com/video",
    });
    expect(getVideoPlayback("https://player.vimeo.com/")).toEqual({
      type: "file",
      src: "https://player.vimeo.com/",
    });
    expect(getVideoPlayback("https://vimeo.com/sobre")).toEqual({
      type: "file",
      src: "https://vimeo.com/sobre",
    });
  });

  it("trata arquivo local e link quebrado como arquivo", () => {
    expect(getVideoPlayback("/uploads/campo.mp4")).toEqual({
      type: "file",
      src: "/uploads/campo.mp4",
    });
    expect(getVideoPlayback("nao-e-url")).toEqual({ type: "file", src: "nao-e-url" });
    expect(getVideoPlayback("https://exemplo.com/video.mp4")).toEqual({
      type: "file",
      src: "https://exemplo.com/video.mp4",
    });
  });

  it("monta a miniatura do YouTube e não a de arquivo local", () => {
    expect(getVideoThumbnail("https://youtu.be/abc123")).toBe(
      "https://i.ytimg.com/vi/abc123/hqdefault.jpg"
    );
    expect(getVideoThumbnail("/uploads/campo.mp4")).toBeNull();
    expect(getVideoThumbnail("nao-e-url")).toBeNull();
    expect(getVideoThumbnail("https://vimeo.com/123456")).toBeNull();
  });
});
