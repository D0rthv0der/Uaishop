import { describe, expect, it } from "vitest";
import { MAX_VIDEO_BYTES, getVideoPlayback, getVideoThumbnail, validateVideoFile } from "@/lib/video";

function video(name: string, type: string, size = 20) {
  const file = new File([new Uint8Array(1)], name, { type });
  Object.defineProperty(file, "size", { value: size });
  return file;
}

describe("validateVideoFile", () => {
  it("aceita mp4, webm e mov e recusa o resto", () => {
    expect(validateVideoFile(video("campo.mp4", "video/mp4"))).toEqual({ ok: true });
    expect(validateVideoFile(video("campo.webm", ""))).toEqual({ ok: true });
    expect(validateVideoFile(video("campo.MOV", "application/octet-stream"))).toEqual({ ok: true });
    expect(validateVideoFile(video("campo.gif", "image/gif"))).toEqual({
      error: "O vídeo deve ser MP4, WEBM ou MOV.",
    });
  });

  it("recusa arquivo acima de 60 MB", () => {
    expect(validateVideoFile(video("grande.mp4", "video/mp4", MAX_VIDEO_BYTES + 1))).toEqual({
      error: "O vídeo pode ter no máximo 60 MB.",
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
