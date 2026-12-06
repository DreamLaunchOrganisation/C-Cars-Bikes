"use server";

import { refreshReviews } from "@/lib/reviews";
import { reviewInputSchema, type ReviewFieldName, type ReviewState } from "@/lib/reviews/schema";
import { TooManyReviewsError, writeReview } from "@/lib/reviews/store";
import { StorageNotConfiguredError } from "@/lib/content/store";

const FIELDS: ReviewFieldName[] = ["name", "rating", "comment"];

/** Délai minimum entre l'affichage du formulaire et l'envoi (anti-robots). */
const MIN_FILL_TIME_MS = 3000;

const THANKS = "Merci ! Votre avis est en ligne.";

/** Server Action du formulaire d'avis (sans compte) : publie l'avis tout de suite. */
export async function submitReview(_prev: ReviewState, formData: FormData): Promise<ReviewState> {
  const values = Object.fromEntries(FIELDS.map((f) => [f, String(formData.get(f) ?? "")])) as Record<
    ReviewFieldName,
    string
  >;

  // --- Anti-spam : champ piège rempli ou envoi trop rapide → on ignore en silence
  const honeypot = String(formData.get("website") ?? "");
  const startedAt = Number(formData.get("startedAt") ?? 0);
  if (honeypot || (startedAt && Date.now() - startedAt < MIN_FILL_TIME_MS)) {
    return { status: "success", message: THANKS };
  }

  const parsed = reviewInputSchema.safeParse(values);
  if (!parsed.success) {
    const errors: ReviewState["errors"] = {};
    for (const issue of parsed.error.issues) {
      const field = issue.path[0] as ReviewFieldName;
      errors[field] ??= issue.message;
    }
    return { status: "error", message: "Merci de corriger les champs indiqués.", errors, values };
  }

  try {
    await writeReview(parsed.data);
  } catch (error) {
    if (error instanceof TooManyReviewsError) return { status: "error", message: error.message, values };
    if (!(error instanceof StorageNotConfiguredError)) console.error("[reviews] avis non enregistré :", error);
    return { status: "error", message: "Votre avis n'a pas pu être enregistré. Merci de réessayer.", values };
  }

  refreshReviews();
  return { status: "success", message: THANKS };
}
