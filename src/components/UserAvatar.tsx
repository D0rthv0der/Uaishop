"use client";

import { useEffect, useState } from "react";

export function UserAvatar({
  src,
  name,
  className = "w-9 h-9",
  initialClassName = "text-sm",
}: {
  src?: string | null;
  name?: string | null;
  className?: string;
  initialClassName?: string;
}) {
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);
  const initial = String(name || "U").charAt(0).toUpperCase();
  const ready = Boolean(src) && loadedSrc === src;

  useEffect(() => {
    if (!src) return;
    const image = new Image();
    const markReady = () => setLoadedSrc(src);
    image.onload = markReady;
    image.src = src;
    return () => {
      image.onload = null;
    };
  }, [src]);

  return (
    <div
      className={`relative shrink-0 overflow-hidden rounded-full bg-primary-100 ${className}`}
    >
      {ready ? (
        <img
          src={src as string}
          alt=""
          className="absolute inset-0 h-full w-full object-cover"
        />
      ) : (
        <span
          aria-hidden="true"
          className={`absolute inset-0 flex items-center justify-center font-bold text-primary-800 ${initialClassName}`}
        >
          {initial}
        </span>
      )}
    </div>
  );
}
