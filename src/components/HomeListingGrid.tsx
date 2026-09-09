"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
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
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-6 lg:grid-cols-4">
      {items.map((tractor) => (
        <HomeListingCard
          key={tractor.id}
          tractor={tractor}
          isFavorite={favIds.includes(tractor.id)}
          onFavorite={onFavorite}
        />
      ))}
    </div>
  );
}
