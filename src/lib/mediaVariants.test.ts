import { describe, expect, it } from "vitest";
import { listingCompanionUrls, listingThumbUrl } from "@/lib/mediaVariants";

describe("mediaVariants", () => {
  it("deriva a miniatura progressiva", () => {
    expect(listingThumbUrl("/uploads/abc-1.webp")).toBe("/uploads/abc-1.thumb.webp");
    expect(listingThumbUrl("/uploads/abc-1.jpg")).toBe("/uploads/abc-1.thumb.webp");
    expect(listingThumbUrl("/uploads/abc-1.thumb.webp")).toBeNull();
    expect(listingThumbUrl("https://cdn.exemplo/x.jpg")).toBeNull();
  });

  it("lista a foto e a miniatura para limpeza", () => {
    expect(listingCompanionUrls("/uploads/abc-1.webp")).toEqual([
      "/uploads/abc-1.webp",
      "/uploads/abc-1.thumb.webp",
    ]);
  });
});
