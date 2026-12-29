import { Checker } from "@/components/ui/Checker";
import { Reveal } from "@/components/ui/Reveal";
import { getReviews } from "@/lib/reviews";
import { getTexts } from "@/lib/content";
import { TextLines } from "@/components/ui/TextLines";
import { averageRating } from "@/lib/reviews/schema";
import { ReviewForm } from "./ReviewForm";
import { ReviewList } from "./ReviewList";
import styles from "./Reviews.module.css";

/**
 * Fiche Google Maps de l'atelier (C/CARS&BIKES), ouverte directement grâce à son identifiant (cid),
 * au lieu d'une recherche qui affiche une liste de résultats.
 */
const REVIEWS_URL = "https://maps.google.com/?cid=10461268896420902478";

const formatScore = (n: number) => n.toLocaleString("fr-BE", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

export async function Reviews() {
  const [reviews, t] = await Promise.all([getReviews(), getTexts()]);
  const average = averageRating(reviews);

  return (
    <>
      <Checker />
      <section className={styles.reviews} aria-labelledby="reviews-title">
        <Reveal className="wrap">
          <p className={styles.stars} aria-hidden="true">
            ★★★★★
          </p>
          <h2 id="reviews-title" className={`display ${styles.title}`}>
            <TextLines text={t["reviews.title"]} />
          </h2>
          {average !== null ? (
            <p className={styles.score}>
              <strong>{formatScore(average)}</strong>/5 · {reviews.length} avis
            </p>
          ) : (
            <p className={styles.text}>
              <TextLines text={t["reviews.empty"]} />
            </p>
          )}
          {average !== null && (
            <p className={styles.text}>
              <TextLines text={t["reviews.intro"]} />
            </p>
          )}

          {reviews.length > 0 && <ReviewList reviews={reviews} />}
          <ReviewForm googleUrl={REVIEWS_URL} />
        </Reveal>
      </section>
      <Checker />
    </>
  );
}
