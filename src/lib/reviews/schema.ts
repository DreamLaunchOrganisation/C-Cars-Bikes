import { z } from "zod";

/*
 * Avis laissés par les visiteurs sur le site (sans compte).
 * Publiés tout de suite ; le gérant peut les supprimer depuis l'admin.
 */

export const MAX_REVIEW_NAME = 60;
export const MAX_REVIEW_COMMENT = 1000;
export const MIN_REVIEW_COMMENT = 2;

/** Liens refusés : quasi toujours du spam. */
const LINK = /(https?:\/\/|www\.|\b[a-z0-9-]+\.(com|net|org|ru|xyz|info|biz|top)\b)/i;

/** Ce que le visiteur saisit. */
export const reviewInputSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Indiquez votre nom.")
    .max(MAX_REVIEW_NAME, `${MAX_REVIEW_NAME} caractères maximum.`)
    .refine((v) => !LINK.test(v), "Les liens ne sont pas autorisés."),
  rating: z.coerce
    .number({ error: "Choisissez une note de 1 à 5 étoiles." })
    .int("Choisissez une note de 1 à 5 étoiles.")
    .min(1, "Choisissez une note de 1 à 5 étoiles.")
    .max(5, "Choisissez une note de 1 à 5 étoiles."),
  comment: z
    .string()
    .trim()
    .min(MIN_REVIEW_COMMENT, `Votre avis doit faire au moins ${MIN_REVIEW_COMMENT} caractères.`)
    .max(MAX_REVIEW_COMMENT, `${MAX_REVIEW_COMMENT} caractères maximum.`)
    .refine((v) => !LINK.test(v), "Les liens ne sont pas autorisés dans les avis."),
});

/** Avis enregistré : `id` est son chemin dans le store (reviews/…json). */
export const reviewSchema = reviewInputSchema.extend({
  id: z.string().min(1),
  createdAt: z.iso.datetime(),
});

export type ReviewInput = z.infer<typeof reviewInputSchema>;
export type Review = z.infer<typeof reviewSchema>;

export type ReviewFieldName = keyof ReviewInput;

export type ReviewState = {
  status: "idle" | "success" | "error";
  message?: string;
  errors?: Partial<Record<ReviewFieldName, string>>;
  /** Valeurs saisies, renvoyées en cas d'erreur pour ne rien perdre. */
  values?: Partial<Record<ReviewFieldName, string>>;
  /** Avis tout juste publié : la page défile jusqu'à lui pour le montrer. */
  reviewId?: string;
};

export const initialReviewState: ReviewState = { status: "idle" };

/** « 12 mars 2026 », à l'heure belge. */
export function formatReviewDate(iso: string): string {
  return new Intl.DateTimeFormat("fr-BE", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Europe/Brussels",
  }).format(new Date(iso));
}

/** Moyenne arrondie à 0,1 (null sans avis). */
export function averageRating(reviews: Pick<Review, "rating">[]): number | null {
  if (reviews.length === 0) return null;
  const sum = reviews.reduce((total, r) => total + r.rating, 0);
  return Math.round((sum / reviews.length) * 10) / 10;
}
