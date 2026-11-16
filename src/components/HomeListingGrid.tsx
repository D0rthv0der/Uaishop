"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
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
  const router = useRouter();
  const [favIds, setFavIds] = useState(favoriteIds);

  async function onFavorite(tractorId: string) {
    const next = loginPath(`/anuncios/${tractorId}`);
    if (!isAuthenticated) {
      router.push(next);
      return;
    }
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
      router.refresh();
      router.push(next);
    }
  }

  if (items.length === 0) return null;

  return (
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
  );
}
