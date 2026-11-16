/** Miniatura progressiva ao lado da foto principal: foo.webp → foo.thumb.webp */
export function listingThumbUrl(imageUrl: string): string | null {
  if (!imageUrl.startsWith("/uploads/")) return null;
  if (imageUrl.includes(".thumb.")) return null;
  const match = imageUrl.match(/^(.*)\.([a-z0-9]+)$/i);
  if (!match) return null;
  return `${match[1]}.thumb.webp`;
}

export function listingCompanionUrls(imageUrl: string): string[] {
  const thumb = listingThumbUrl(imageUrl);
  return thumb ? [imageUrl, thumb] : [imageUrl];
}
