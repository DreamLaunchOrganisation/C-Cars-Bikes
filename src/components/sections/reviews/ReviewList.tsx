"use client";

import { useRef, useState, useSyncExternalStore } from "react";
import { RatingStars } from "@/components/ui/RatingStars";
import { formatReviewDate, type Review } from "@/lib/reviews/schema";
import styles from "./Reviews.module.css";

/** Avis affichés d'abord, puis par paquets avec « Voir plus d'avis » : 6 sur PC, 3 sur smartphone. */
const PAGE_DESKTOP = 6;
const PAGE_MOBILE = 3;
/** Même seuil que le CSS (.collapsed dans Reviews.module.css). */
const MOBILE_QUERY = "(max-width: 720px)";

function subscribe(onChange: () => void) {
  const query = window.matchMedia(MOBILE_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}
const isMobile = () => window.matchMedia(MOBILE_QUERY).matches;
const isMobileOnServer = () => false;

export function ReviewList({ reviews }: { reviews: Review[] }) {
  const page = useSyncExternalStore(subscribe, isMobile, isMobileOnServer) ? PAGE_MOBILE : PAGE_DESKTOP;
  // Nombre de paquets supplémentaires ouverts : le nombre d'avis affichés suit la taille d'écran.
  const [extra, setExtra] = useState(0);
  const listRef = useRef<HTMLUListElement>(null);

  const shown = page * (1 + extra);
  const rest = reviews.length - shown;

  function collapse() {
    setExtra(0);
    // Sans cela, on resterait tout en bas, loin des avis encore affichés.
    const list = listRef.current;
    if (list && list.getBoundingClientRect().top < 0) list.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <>
      <ul
        ref={listRef}
        className={`${styles.list} ${extra === 0 ? styles.collapsed : ""}`}
        aria-label="Avis de nos clients"
      >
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
      {(rest > 0 || extra > 0) && (
        <div className={styles.moreButtons}>
          {rest > 0 && (
            <button type="button" className="btn btn-ghost" onClick={() => setExtra((n) => n + 1)}>
              Voir plus d&apos;avis ({rest})
            </button>
          )}
          {extra > 0 && (
            <button type="button" className="btn btn-ghost" onClick={collapse}>
              Réduire les avis
            </button>
          )}
        </div>
      )}
    </>
  );
}
