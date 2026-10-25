"use client";

import { useState } from "react";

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
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const initial = String(name || "U").charAt(0).toUpperCase();
  const showImage = Boolean(src) && failedSrc !== src;

  return (
    <div
      className={`relative shrink-0 overflow-hidden rounded-full bg-primary-100 ${className}`}
    >
      {showImage ? (
        <img
          src={src as string}
          alt="Foto de perfil"
          className="absolute inset-0 h-full w-full object-cover"
          onError={() => setFailedSrc(src ?? null)}
        />
      ) : (
        <span
          className={`absolute inset-0 flex items-center justify-center font-bold text-primary-800 ${initialClassName}`}
        >
          {initial}
        </span>
      )}
    </div>
  );
}
