"use server";

import { refreshReviews } from "@/lib/reviews";
import { reviewInputSchema, type ReviewFieldName, type ReviewState } from "@/lib/reviews/schema";
import { TooManyReviewsError, writeReview } from "@/lib/reviews/store";
import { StorageNotConfiguredError } from "@/lib/content/store";
import { botReason } from "@/lib/anti-spam";

const FIELDS: ReviewFieldName[] = ["name", "rating", "comment"];

const THANKS = "Merci ! Votre avis est en ligne.";

/** Server Action du formulaire d'avis (sans compte) : publie l'avis tout de suite. */
export async function submitReview(_prev: ReviewState, formData: FormData): Promise<ReviewState> {
  const values = Object.fromEntries(FIELDS.map((f) => [f, String(formData.get(f) ?? "")])) as Record<
    ReviewFieldName,
    string
  >;

  // --- Anti-spam : faux « merci » pour un robot, mais trace dans les logs pour pouvoir vérifier
  const bot = botReason(formData);
  if (bot) {
    console.warn(`[reviews] avis ignoré par l'anti-spam : ${bot}`);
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

  let reviewId: string;
  try {
    reviewId = await writeReview(parsed.data);
  } catch (error) {
    if (error instanceof TooManyReviewsError) return { status: "error", message: error.message, values };
    if (!(error instanceof StorageNotConfiguredError)) console.error("[reviews] avis non enregistré :", error);
    return { status: "error", message: "Votre avis n'a pas pu être enregistré. Merci de réessayer.", values };
  }

  refreshReviews();
  return { status: "success", message: THANKS, reviewId };
}
