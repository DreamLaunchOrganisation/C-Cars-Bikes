import "server-only";
import { del, get, list, put } from "@vercel/blob";
import { isStorageConfigured, StorageNotConfiguredError } from "@/lib/content/store";
import { reviewSchema, type Review, type ReviewInput } from "./schema";

/*
 * Un fichier par avis dans Vercel Blob : reviews/<horodatage>-<aléatoire>.json.
 * Deux visiteurs qui écrivent en même temps ne peuvent pas s'écraser,
 * et supprimer un avis ne touche que son fichier.
 */
const PREFIX = "reviews/";
/** Garde-fou contre une avalanche de spam. */
export const MAX_REVIEWS = 500;

/** Chemin d'un avis : seul format accepté pour une suppression. */
const REVIEW_ID = /^reviews\/\d{15}-[A-Za-z0-9-]+\.json$/;

export class TooManyReviewsError extends Error {
  constructor() {
    super("Les avis sont momentanément fermés. Merci de réessayer plus tard.");
  }
}

export function isReviewId(id: string): boolean {
  return REVIEW_ID.test(id);
}

/** Tous les avis, du plus récent au plus ancien (les fichiers illisibles sont ignorés). */
export async function readReviews(): Promise<Review[]> {
  if (!isStorageConfigured()) return [];
  const { blobs } = await list({ prefix: PREFIX, limit: 1000 });
  const reviews = await Promise.all(
    blobs.map(async (blob) => {
      try {
        const file = await get(blob.url, { access: "public" });
        if (!file || file.statusCode !== 200) return null;
        const data = JSON.parse(await new Response(file.stream).text());
        const result = reviewSchema.safeParse({ ...data, id: blob.pathname });
        return result.success ? result.data : null;
      } catch (error) {
        console.error("[reviews] avis illisible :", blob.pathname, error);
        return null;
      }
    }),
  );
  return reviews.filter((r): r is Review => r !== null).toSorted((a, b) => b.createdAt.localeCompare(a.createdAt));
}

/** Enregistre un avis et renvoie son identifiant (chemin du fichier). */
export async function writeReview(input: ReviewInput, now = new Date()): Promise<string> {
  if (!isStorageConfigured()) throw new StorageNotConfiguredError();
  const { blobs } = await list({ prefix: PREFIX, limit: MAX_REVIEWS });
  if (blobs.length >= MAX_REVIEWS) throw new TooManyReviewsError();

  const review = { name: input.name, rating: input.rating, comment: input.comment, createdAt: now.toISOString() };
  const blob = await put(`${PREFIX}${String(now.getTime()).padStart(15, "0")}.json`, JSON.stringify(review), {
    access: "public",
    addRandomSuffix: true,
    contentType: "application/json",
  });
  return blob.pathname;
}

export async function deleteReview(id: string): Promise<void> {
  if (!isStorageConfigured()) throw new StorageNotConfiguredError();
  await del(id);
}
