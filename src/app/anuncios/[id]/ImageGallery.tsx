"use client";

import { useMemo, useState } from "react";
import { Play } from "lucide-react";
import { getVideoPlayback, getVideoThumbnail } from "@/lib/video";

type Image = {
  id: string;
  image_url: string;
};

type Video = {
  id: string;
  video_url: string;
};

type MediaItem =
  | { kind: "image"; id: string; src: string }
  | { kind: "video"; id: string; src: string };

function VideoStage({
  src,
  autoPlay,
}: {
  src: string;
  autoPlay: boolean;
}) {
  const playback = getVideoPlayback(src);
  const embedSrc =
    playback.type === "file" || !autoPlay
      ? playback.src
      : `${playback.src}${playback.src.includes("?") ? "&" : "?"}autoplay=1`;

  if (playback.type === "file") {
    return (
      <video
        src={playback.src}
        controls
        autoPlay={autoPlay}
        playsInline
        className="max-h-full max-w-full w-full h-full object-contain"
        preload="metadata"
      >
        Seu navegador não reproduz este vídeo.
      </video>
    );
  }

  return (
    <iframe
      src={embedSrc}
      title="Vídeo de demonstração do trator"
      className="w-full h-full"
      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
      allowFullScreen
    />
  );
}

function VideoThumb({ src }: { src: string }) {
  const thumb = getVideoThumbnail(src);
  return (
    <span className="relative block w-full h-full bg-earth-900">
      {thumb ? (
        <img src={thumb} alt="" className="w-full h-full object-cover" />
      ) : (
        <video
          src={`${src}#t=0.1`}
          muted
          playsInline
          preload="metadata"
          className="w-full h-full object-cover"
        />
      )}
      <span className="absolute inset-0 bg-black/35" />
      <span className="absolute inset-0 flex items-center justify-center">
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/95 text-primary-700">
          <Play className="w-4 h-4 fill-current" />
        </span>
      </span>
    </span>
  );
}

export default function ImageGallery({
  images,
  videos = [],
}: {
  images: Image[];
  videos?: Video[];
}) {
  const items = useMemo<MediaItem[]>(
    () => [
      ...images.map((image) => ({
        kind: "image" as const,
        id: image.id,
        src: image.image_url,
      })),
      ...videos.map((video) => ({
        kind: "video" as const,
        id: video.id,
        src: video.video_url,
      })),
    ],
    [images, videos]
  );

  const [currentIndex, setCurrentIndex] = useState(0);
  const [playVideo, setPlayVideo] = useState(false);

  function select(index: number) {
    setCurrentIndex(index);
    setPlayVideo(items[index]?.kind === "video");
  }

  if (items.length === 0) {
    return (
      <div className="w-full h-56 sm:h-80 lg:h-[400px] bg-earth-200 flex items-center justify-center rounded-lg">
        <span className="text-earth-500 font-medium">
          Sem imagens disponíveis
        </span>
      </div>
    );
  }

  const current = items[currentIndex] ?? items[0];

  return (
    <div className="flex flex-col gap-4">
      <div className="relative w-full h-56 sm:h-80 lg:h-[400px] bg-earth-900 rounded-lg overflow-hidden flex items-center justify-center">
        {current.kind === "image" ? (
          <img
            src={current.src}
            alt={`Foto ${currentIndex + 1}`}
            className="max-h-full max-w-full object-contain"
          />
        ) : (
          <VideoStage key={current.id} src={current.src} autoPlay={playVideo} />
        )}
      </div>

      {items.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-2">
          {items.map((item, idx) => (
            <button
              key={`${item.kind}-${item.id}`}
              type="button"
              onClick={() => select(idx)}
              aria-label={
                item.kind === "video" ? "Ver vídeo" : `Ver foto ${idx + 1}`
              }
              className={`relative flex-shrink-0 w-24 h-24 rounded-md overflow-hidden border-2 ${
                currentIndex === idx
                  ? "border-primary-500"
                  : "border-transparent opacity-70 hover:opacity-100"
              } transition-all`}
            >
              {item.kind === "image" ? (
                <img
                  src={item.src}
                  alt=""
                  className="w-full h-full object-cover"
                />
              ) : (
                <VideoThumb src={item.src} />
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
