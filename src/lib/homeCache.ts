import { updateTag } from "next/cache";

/** Invalida o cache público da home (ranking/marcas) após mutações. */
export function refreshHomePublicCache() {
  updateTag("home-public");
}
