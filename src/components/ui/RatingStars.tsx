import styles from "./RatingStars.module.css";

/** Note en étoiles (affichage seul), lue « Note : 4 sur 5 » par les lecteurs d'écran. */
export function RatingStars({ rating, className = "" }: { rating: number; className?: string }) {
  return (
    <span className={`${styles.stars} ${className}`} role="img" aria-label={`Note : ${rating} sur 5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <span key={n} aria-hidden="true" className={n <= rating ? styles.on : styles.off}>
          ★
        </span>
      ))}
    </span>
  );
}
