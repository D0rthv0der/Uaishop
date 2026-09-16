export const LISTING_MEDIA_ANUNCIO = "anuncio";

export const listingCoverImages = {
  where: { tipo: LISTING_MEDIA_ANUNCIO },
  take: 1,
  orderBy: { created_at: "asc" as const },
};
