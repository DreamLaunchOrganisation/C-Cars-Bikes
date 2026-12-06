import { Checker } from "@/components/ui/Checker";
import { Reveal } from "@/components/ui/Reveal";
import { getReviews } from "@/lib/reviews";
import { averageRating } from "@/lib/reviews/schema";
import { ReviewForm } from "./ReviewForm";
import { ReviewList } from "./ReviewList";
import styles from "./Reviews.module.css";

/** Lien vers la page d'avis Google de l'atelier (à renseigner). */
const REVIEWS_URL = "https://www.google.com/maps/search/?api=1&query=Cars+%26+Bikes+Trazegnies";

const formatScore = (n: number) => n.toLocaleString("fr-BE", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

export async function Reviews() {
  const reviews = await getReviews();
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
            Ils nous ont confié leur véhicule
          </h2>
          {average !== null ? (
            <p className={styles.score}>
              <strong>{formatScore(average)}</strong>/5 · {reviews.length} avis
            </p>
          ) : (
            <p className={styles.text}>Soyez le premier à partager votre expérience !</p>
          )}
          {average !== null && (
            <p className={styles.text}>Découvrez les avis de nos clients et partagez votre expérience à votre tour.</p>
          )}

          {reviews.length > 0 && <ReviewList reviews={reviews} />}
          <ReviewForm googleUrl={REVIEWS_URL} />
        </Reveal>
      </section>
      <Checker />
    </>
  );
}
