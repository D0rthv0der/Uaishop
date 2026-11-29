"use client";

import { useState } from "react";
import { toggleFavorite } from "@/app/actions/favorite";
import { HomeListingCard, type HomeListing } from "@/components/HomeListingCard";
import { isAuthRequiredMessage, loginPath } from "@/lib/loginPath";

export function HomeListingGrid({
  items,
  favoriteIds,
  isAuthenticated,
}: {
  items: HomeListing[];
  favoriteIds: string[];
  isAuthenticated: boolean;
}) {
  const [favIds, setFavIds] = useState(favoriteIds);
  const [notice, setNotice] = useState("");

  async function onFavorite(tractorId: string) {
    const next = loginPath(`/anuncios/${tractorId}`);
    if (!isAuthenticated) {
      window.location.assign(next);
      return;
    }
    setNotice("");
    try {
      const result = await toggleFavorite(tractorId);
      if (result?.success) {
        setFavIds((current) =>
          current.includes(tractorId)
            ? current.filter((id) => id !== tractorId)
            : [...current, tractorId]
        );
        return;
      }
      if (isAuthRequiredMessage(result?.error)) {
        window.location.reload();
        return;
      }
      setNotice(result?.error || "Não foi possível salvar este anúncio.");
    } catch {
      setNotice("Não foi possível salvar este anúncio.");
    }
  }

  if (items.length === 0) return null;

  return (
    <div>
      {notice && (
        <p className="mb-4 rounded-md border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700">
          {notice}
        </p>
      )}
    <div
      className="-mx-4 overflow-x-auto overscroll-x-contain px-4 pb-2 touch-pan-x scrollbar-none sm:mx-0 sm:px-0"
      aria-roledescription="carrossel"
      aria-label="Lista de anúncios"
    >
      <div className="flex w-max snap-x snap-mandatory gap-4 sm:gap-6">
        {items.map((tractor) => (
          <div key={tractor.id} className="w-[min(18rem,78vw)] shrink-0 snap-start">
            <HomeListingCard
              tractor={tractor}
              isFavorite={favIds.includes(tractor.id)}
              onFavorite={onFavorite}
            />
          </div>
        ))}
      </div>
    </div>
    </div>
  );
}
