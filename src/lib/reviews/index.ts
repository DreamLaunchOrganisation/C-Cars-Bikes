import "server-only";
import { cacheLife, cacheTag, updateTag } from "next/cache";
import { readReviews } from "./store";
import type { Review } from "./schema";

export const REVIEWS_TAG = "reviews";

/** Avis du site, mis en cache (rendu statique) et rafraîchis à chaque ajout ou suppression. */
export async function getReviews(): Promise<Review[]> {
  "use cache";
  cacheTag(REVIEWS_TAG);
  cacheLife("max");
  return readReviews();
}

/** À appeler depuis une Server Action après un ajout ou une suppression. */
export function refreshReviews(): void {
  updateTag(REVIEWS_TAG);
}
