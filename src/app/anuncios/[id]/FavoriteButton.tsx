"use client";

import { useState } from "react";
import { toggleFavorite } from "@/app/actions/favorite";
import { useRouter } from "next/navigation";
import { isAuthRequiredMessage, loginPath } from "@/lib/loginPath";

export default function FavoriteButton({ tractorId, initialIsFavorite }: { tractorId: string, initialIsFavorite: boolean }) {
  const [isFavorite, setIsFavorite] = useState(initialIsFavorite);
  const [loading, setLoading] = useState(false);

  const router = useRouter();

  async function handleToggle() {
    setLoading(true);
    const result = await toggleFavorite(tractorId);
    if (result?.success) {
      setIsFavorite(!isFavorite);
    } else if (result?.error) {
      if (isAuthRequiredMessage(result.error)) {
        router.refresh();
        router.push(loginPath(`/anuncios/${tractorId}`));
      } else {
        alert(result.error);
      }
    }
    setLoading(false);
  }

  return (
    <button
      onClick={handleToggle}
      disabled={loading}
      className={`flex min-h-11 w-full items-center justify-center gap-2 rounded-md border px-4 py-2 font-medium transition-colors sm:w-auto ${
        isFavorite 
          ? 'bg-red-50 text-red-600 border-red-200 hover:bg-red-100' 
          : 'bg-white text-earth-700 border-earth-300 hover:bg-earth-50'
      }`}
    >
      <svg 
        xmlns="http://www.w3.org/2000/svg" 
        viewBox="0 0 24 24" 
        fill={isFavorite ? "currentColor" : "none"} 
        stroke="currentColor" 
        strokeWidth="2" 
        strokeLinecap="round" 
        strokeLinejoin="round" 
        className="w-5 h-5"
      >
        <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
      </svg>
      {isFavorite ? "Já está nos salvos" : "Salvar para depois"}
    </button>
  );
}
