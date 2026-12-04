"use client";

import { useState } from "react";
import { toggleFavorite } from "@/app/actions/favorite";
import { useRouter } from "next/navigation";

import { Heart } from "lucide-react";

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
      if (result.error.includes("autenticado")) {
        router.push("/auth/login");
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
      className={`flex items-center justify-center gap-2 px-4 py-2 rounded-md font-medium border transition-colors ${
        isFavorite 
          ? 'bg-red-50 text-red-600 border-red-200 hover:bg-red-100' 
          : 'bg-white text-earth-700 border-earth-300 hover:bg-earth-50'
      }`}
    >
      <Heart className={`w-5 h-5 ${isFavorite ? "fill-current" : ""}`} />
      {isFavorite ? 'Salvo nos Favoritos' : 'Salvar Favorito'}
    </button>
  );
}
