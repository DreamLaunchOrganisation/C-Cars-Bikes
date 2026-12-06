"use client";

import { removeReview } from "@/actions/admin";
import { RatingStars } from "@/components/ui/RatingStars";
import { averageRating, formatReviewDate, type Review } from "@/lib/reviews/schema";
import { useConfirm } from "./ConfirmDialog";
import { StatusLine } from "./parts";
import { useAdminAction } from "./useAdminAction";
import styles from "./admin.module.css";

/** Avis laissés par les visiteurs : publiés tout de suite, le gérant retire ceux qui posent problème. */
export function ReviewsEditor({ reviews }: { reviews: Review[] }) {
  const { pending, status, run } = useAdminAction();
  const confirm = useConfirm();
  const average = averageRating(reviews);

  return (
    <section className={styles.panel} aria-labelledby="reviews-title">
      <h2 id="reviews-title" className={styles.panelTitle}>
        Avis des visiteurs ({reviews.length})
      </h2>
      <p className={styles.muted}>
        Les avis laissés sur le site sont publiés tout de suite. Supprimez ici ceux qui sont déplacés ou faux.
        {average !== null && ` Note moyenne : ${average.toLocaleString("fr-BE")}/5.`}
      </p>

      <StatusLine status={status} />

      {reviews.length === 0 ? (
        <p className={styles.muted}>Aucun avis pour le moment.</p>
      ) : (
        <ul className={styles.reviewList}>
          {reviews.map((review) => (
            <li key={review.id} className={styles.review}>
              <div className={styles.reviewHead}>
                <RatingStars rating={review.rating} />
                <strong>{review.name}</strong>
                <time dateTime={review.createdAt} className={styles.muted}>
                  {formatReviewDate(review.createdAt)}
                </time>
              </div>
              <p className={styles.reviewComment}>{review.comment}</p>
              <button
                type="button"
                className={`${styles.iconBtn} ${styles.danger} ${styles.reviewDelete}`}
                aria-label={`Supprimer l'avis de ${review.name}`}
                disabled={pending}
                onClick={async () => {
                  const ok = await confirm({
                    title: `Supprimer l'avis de « ${review.name} » ?`,
                    message: "Il sera retiré du site définitivement.",
                  });
                  if (ok) run(() => removeReview(review.id), "Avis supprimé.");
                }}
              >
                ✕
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
