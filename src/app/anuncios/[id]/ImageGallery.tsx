"use client";

import { useState } from "react";

interface Image {
  id: string;
  image_url: string;
}

export default function ImageGallery({ images }: { images: Image[] }) {
  const [currentIndex, setCurrentIndex] = useState(0);

  if (!images || images.length === 0) {
    return (
      <div className="w-full h-56 sm:h-80 lg:h-[400px] bg-earth-200 flex items-center justify-center rounded-lg">
        <span className="text-earth-500 font-medium">Sem imagens disponíveis</span>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Main Image */}
      <div className="relative w-full h-56 sm:h-80 lg:h-[400px] bg-earth-900 rounded-lg overflow-hidden flex items-center justify-center">
        <img
          src={images[currentIndex].image_url}
          alt={`Foto ${currentIndex + 1}`}
          className="max-h-full max-w-full object-contain"
        />
      </div>
      
      {/* Thumbnails */}
      <div className="flex gap-2 overflow-x-auto pb-2">
        {images.map((img, idx) => (
          <button
            key={img.id}
            onClick={() => setCurrentIndex(idx)}
            className={`flex-shrink-0 w-24 h-24 rounded-md overflow-hidden border-2 ${currentIndex === idx ? 'border-primary-500' : 'border-transparent opacity-70 hover:opacity-100'} transition-all`}
          >
            <img src={img.image_url} alt={`Thumb ${idx + 1}`} className="w-full h-full object-cover" />
          </button>
        ))}
      </div>
    </div>
  );
}
