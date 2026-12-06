"use client";

import { useState } from "react";
import { RatingStars } from "@/components/ui/RatingStars";
import { formatReviewDate, type Review } from "@/lib/reviews/schema";
import styles from "./Reviews.module.css";

/** Avis affichés d'abord, puis par paquets avec « Voir plus d'avis ». */
const PAGE = 6;

export function ReviewList({ reviews }: { reviews: Review[] }) {
  const [shown, setShown] = useState(PAGE);
  const rest = reviews.length - shown;

  return (
    <>
      <ul className={styles.list} aria-label="Avis de nos clients">
        {reviews.slice(0, shown).map((review) => (
          <li key={review.id} className={styles.card}>
            <RatingStars rating={review.rating} />
            <p className={styles.comment}>{review.comment}</p>
            <p className={styles.author}>
              <strong>{review.name}</strong>
              <time dateTime={review.createdAt}>{formatReviewDate(review.createdAt)}</time>
            </p>
          </li>
        ))}
      </ul>
      {rest > 0 && (
        <button type="button" className={`btn btn-ghost ${styles.more}`} onClick={() => setShown((n) => n + PAGE)}>
          Voir plus d&apos;avis ({rest})
        </button>
      )}
    </>
  );
}
