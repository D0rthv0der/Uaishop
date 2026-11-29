"use client";

import { useEffect, useState } from "react";
import { listingThumbUrl } from "@/lib/mediaVariants";

export function ListingPhoto({
  src,
  alt,
  className,
  wrapperClassName,
  mode = "progressive",
}: {
  src?: string | null;
  alt: string;
  className?: string;
  wrapperClassName?: string;
  /** thumb = prefere miniatura (listas). progressive = miniatura e depois a foto maior. */
  mode?: "thumb" | "progressive";
}) {
  const thumb = src ? listingThumbUrl(src) : null;
  const [failed, setFailed] = useState(false);
  const [thumbFailed, setThumbFailed] = useState(false);
  const [fullSrc, setFullSrc] = useState<string | null>(
    mode === "thumb" ? null : thumb ? null : src || null
  );
  const [tracked, setTracked] = useState({ src, mode, thumb });
  if (tracked.src !== src || tracked.mode !== mode || tracked.thumb !== thumb) {
    setTracked({ src, mode, thumb });
    setFailed(false);
    setThumbFailed(false);
    setFullSrc(mode === "thumb" ? null : thumb ? null : src || null);
  }

  useEffect(() => {
    if (mode === "thumb" || !src || !thumb) return;

    let cancelled = false;
    const img = new Image();
    img.decoding = "async";
    img.onload = () => {
      if (!cancelled) setFullSrc(src);
    };
    img.onerror = () => {
      if (!cancelled) setFullSrc(src);
    };
    img.src = src;
    return () => {
      cancelled = true;
    };
  }, [src, thumb, mode]);

  const showImage = Boolean(src) && !failed;
  const current =
    mode === "thumb"
      ? thumb && !thumbFailed
        ? thumb
        : src
      : fullSrc || (thumb && !thumbFailed ? thumb : null) || src;
  const isPreview = Boolean(
    mode === "progressive" && thumb && !thumbFailed && !fullSrc
  );

  return (
    <div className={wrapperClassName ?? "absolute inset-0 bg-earth-100"}>
      {showImage && current ? (
        <img
          src={current}
          alt={alt}
          loading="lazy"
          decoding="async"
          className={`${className ?? ""} ${isPreview ? "opacity-80" : "opacity-100"} transition-opacity duration-500`}
          onError={() => {
            if (current === thumb && src) {
              setThumbFailed(true);
              setFullSrc(src);
              return;
            }
            setFailed(true);
          }}
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center bg-earth-100 font-medium text-earth-400">
          Sem imagem
        </div>
      )}
    </div>
  );
}
