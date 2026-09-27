"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toggleFavorite } from "@/app/actions/favorite";
import { HomeListingCard, type HomeListing } from "@/components/HomeListingCard";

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
  const reel = items.length > 1 ? [...items, ...items] : items;

  async function onFavorite(tractorId: string) {
    if (!isAuthenticated) {
      router.push("/auth/login");
      return;
    }
    const result = await toggleFavorite(tractorId);
    if (result?.success) {
      setFavIds((current) =>
        current.includes(tractorId)
          ? current.filter((id) => id !== tractorId)
          : [...current, tractorId]
      );
    } else if (result?.error?.includes("Entre na sua conta")) {
      router.push("/auth/login");
    }
  }

  return (
    <div className="overflow-hidden" aria-roledescription="carrossel">
      <div className="home-reel flex w-max gap-5 sm:gap-6">
        {reel.map((tractor, index) => (
          <div key={`${tractor.id}-${index}`} className="w-[18rem] shrink-0">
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
