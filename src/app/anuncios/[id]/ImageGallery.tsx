"use client";

import { useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Play } from "lucide-react";
import { ListingPhoto } from "@/components/ListingPhoto";
import { listingThumbUrl } from "@/lib/mediaVariants";
import { getVideoPlayback, getVideoThumbnail } from "@/lib/video";
import { MediaLightbox, ZoomHint } from "./MediaLightbox";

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
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const touchStartX = useRef<number | null>(null);
  const touchMoved = useRef(false);

  const imageItems = useMemo(
    () =>
      items
        .map((item, index) =>
          item.kind === "image"
            ? {
                id: item.id,
                src: item.src,
                alt: `Foto ampliada ${index + 1}`,
                galleryIndex: index,
              }
            : null
        )
        .filter(
          (
            item
          ): item is {
            id: string;
            src: string;
            alt: string;
            galleryIndex: number;
          } => Boolean(item)
        ),
    [items]
  );

  const lightboxStart = Math.max(
    0,
    imageItems.findIndex((item) => item.galleryIndex === currentIndex)
  );

  function select(index: number) {
    const next = (index + items.length) % items.length;
    setCurrentIndex(next);
    setPlayVideo(items[next]?.kind === "video");
  }

  function openLightbox() {
    if (items[currentIndex]?.kind !== "image") return;
    setLightboxOpen(true);
  }

  if (items.length === 0) {
    return (
      <div className="flex aspect-[4/3] w-full items-center justify-center rounded-lg bg-earth-200 sm:aspect-auto sm:h-80 lg:h-[400px]">
        <span className="text-earth-500 font-medium">
          Sem imagens disponíveis
        </span>
      </div>
    );
  }

  const current = items[currentIndex] ?? items[0];

  return (
    <div className="flex flex-col gap-4">
      <div
        className="relative flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded-lg bg-earth-900 sm:aspect-auto sm:h-80 lg:h-[400px]"
        onTouchStart={(event) => {
          touchMoved.current = false;
          touchStartX.current = event.changedTouches[0]?.clientX ?? null;
        }}
        onTouchMove={(event) => {
          if (touchStartX.current == null) return;
          const delta = Math.abs(
            (event.touches[0]?.clientX ?? 0) - touchStartX.current
          );
          if (delta > 12) touchMoved.current = true;
        }}
        onTouchEnd={(event) => {
          if (touchStartX.current == null) return;
          const delta =
            (event.changedTouches[0]?.clientX ?? 0) - touchStartX.current;
          touchStartX.current = null;
          if (items.length > 1) {
            if (delta > 40) {
              select(currentIndex - 1);
              return;
            }
            if (delta < -40) {
              select(currentIndex + 1);
              return;
            }
          }
          if (!touchMoved.current && current.kind === "image") {
            openLightbox();
          }
        }}
      >
        {current.kind === "image" ? (
          <button
            type="button"
            onClick={openLightbox}
            className="absolute inset-0 block cursor-zoom-in"
            aria-label={`Ampliar foto ${currentIndex + 1}`}
          >
            <ListingPhoto
              src={current.src}
              alt={`Foto ${currentIndex + 1}`}
              wrapperClassName="absolute inset-0"
              className="h-full w-full object-cover"
            />
            <ZoomHint />
          </button>
        ) : (
          <VideoStage key={current.id} src={current.src} autoPlay={playVideo} />
        )}
        {items.length > 1 && (
          <>
            <button
              type="button"
              onClick={() => select(currentIndex - 1)}
              className="absolute top-1/2 left-2 z-20 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/45 text-white sm:hidden"
              aria-label="Mídia anterior"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => select(currentIndex + 1)}
              className="absolute top-1/2 right-2 z-20 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/45 text-white sm:hidden"
              aria-label="Próxima mídia"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </>
        )}
      </div>

      <MediaLightbox
        images={imageItems}
        startIndex={lightboxStart}
        open={lightboxOpen}
        onClose={() => setLightboxOpen(false)}
      />

      {items.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-none">
          {items.map((item, idx) => (
            <button
              key={`${item.kind}-${item.id}`}
              type="button"
              onClick={() => select(idx)}
              aria-label={
                item.kind === "video" ? "Ver vídeo" : `Ver foto ${idx + 1}`
              }
              className={`relative h-16 w-16 flex-shrink-0 overflow-hidden rounded-md border-2 sm:h-24 sm:w-24 ${
                currentIndex === idx
                  ? "border-primary-500"
                  : "border-transparent opacity-70 hover:opacity-100"
              } transition-all`}
            >
              {item.kind === "image" ? (
                <img
                  src={listingThumbUrl(item.src) || item.src}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover"
                  onError={(event) => {
                    event.currentTarget.src = item.src;
                  }}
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
