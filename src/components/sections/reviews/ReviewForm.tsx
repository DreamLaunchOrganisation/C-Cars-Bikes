"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect, useRef, useState } from "react";
import { submitReview } from "@/actions/reviews";
import { HONEYPOT_FIELD, withElapsed } from "@/lib/anti-spam";
import {
  initialReviewState,
  MAX_REVIEW_COMMENT,
  MAX_REVIEW_NAME,
  type ReviewState,
} from "@/lib/reviews/schema";
import { announcePublished } from "./published";
import styles from "./Reviews.module.css";

/** Durée d'affichage du message de remerciement. */
const TOAST_MS = 5000;

const RATING_LABELS = ["", "Décevant", "Moyen", "Bien", "Très bien", "Excellent"];

/**
 * Boutons « Laisser un avis » / « Avis Google » et formulaire d'avis (nom, note, commentaire).
 * L'avis est publié tout de suite, sans compte.
 */
export function ReviewForm({ googleUrl }: { googleUrl: string }) {
  const router = useRouter();
  // Server Action appelée via une fonction client : la page reste 100 % statique
  // Heure d'ouverture du formulaire (anti-robots) ; la durée est calculée dans le navigateur à l'envoi
  const openedAt = useRef(0);
  const [state, formAction, pending] = useActionState(
    (prev: ReviewState, formData: FormData) => submitReview(prev, withElapsed(formData, openedAt.current)),
    initialReviewState,
  );

  // Formulaire ouvert pour l'état courant ; il se referme tout seul après un envoi réussi
  const [openedFor, setOpenedFor] = useState<ReviewState | null>(null);
  const open = openedFor !== null && (openedFor === state || state.status === "error");

  // Note choisie, liée à l'état courant : remise à zéro après envoi, gardée après une erreur
  const [picked, setPicked] = useState({ value: 0, for: state });
  const rating = picked.for === state ? picked.value : Number(state.values?.rating) || 0;
  const [hover, setHover] = useState(0);

  const formRef = useRef<HTMLFormElement>(null);

  // Le chrono repart à chaque ouverture du formulaire (et après une erreur)
  useEffect(() => {
    if (open) openedAt.current = Date.now();
  }, [open, state]);

  // Avis publié : la liste se met à jour, puis elle défile jusqu'à lui (voir ReviewList)
  useEffect(() => {
    if (state.status !== "success") return;
    if (state.reviewId) announcePublished(state.reviewId);
    router.refresh();
  }, [state, router]);

  // Message de remerciement en toast, qui disparaît tout seul (lié à l'envoi qui l'a produit)
  const [dismissed, setDismissed] = useState<ReviewState | null>(null);
  const showToast = state.status === "success" && dismissed !== state;
  useEffect(() => {
    if (state.status !== "success") return;
    const timer = setTimeout(() => setDismissed(state), TOAST_MS);
    return () => clearTimeout(timer);
  }, [state]);

  const v = state.values ?? {};
  const err = state.errors ?? {};
  const shownRating = hover || rating;

  return (
    <div className={styles.formZone}>
      <div className={styles.actions}>
        {!open && (
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setOpenedFor(state);
              requestAnimationFrame(() => formRef.current?.querySelector<HTMLInputElement>("#review-name")?.focus());
            }}
          >
            Laisser un avis
          </button>
        )}
        <a href={googleUrl} target="_blank" rel="noopener noreferrer" className="btn btn-ghost">
          Voir nos avis Google →
        </a>
      </div>

      <div role="status" aria-live="polite">
        {showToast && (
          <div className={styles.toast}>
            <span className={styles.toastIcon} aria-hidden="true">
              ✓
            </span>
            {state.message}
            <button type="button" className={styles.toastClose} aria-label="Fermer" onClick={() => setDismissed(state)}>
              ✕
            </button>
          </div>
        )}
      </div>

      {open && (
        <form ref={formRef} action={formAction} className={styles.form} aria-describedby="review-status">
          {/* Champ piège invisible pour les robots */}
          <div className={styles.honeypot} aria-hidden="true">
            <label htmlFor="review-zx">Ne pas remplir</label>
            <input id="review-zx" name={HONEYPOT_FIELD} tabIndex={-1} autoComplete="off" data-1p-ignore data-lpignore="true" data-bwignore />
          </div>

          <div className={styles.field}>
            <label htmlFor="review-name">
              Nom <em aria-hidden="true">*</em>
            </label>
            <input
              id="review-name"
              name="name"
              required
              maxLength={MAX_REVIEW_NAME}
              autoComplete="name"
              placeholder="Ex. Julien D."
              defaultValue={v.name}
              aria-invalid={!!err.name}
              aria-describedby={err.name ? "review-name-error" : undefined}
            />
            {err.name && (
              <span id="review-name-error" className={styles.error}>
                {err.name}
              </span>
            )}
          </div>

          <fieldset className={styles.field} aria-describedby={err.rating ? "review-rating-error" : undefined}>
            <legend>
              Note <em aria-hidden="true">*</em>
            </legend>
            <div className={styles.ratingRow}>
              <div className={styles.ratingInput} onMouseLeave={() => setHover(0)}>
                {[1, 2, 3, 4, 5].map((n) => (
                  <label key={n} className={n <= shownRating ? styles.starOn : ""} onMouseEnter={() => setHover(n)}>
                    <input
                      type="radio"
                      name="rating"
                      value={n}
                      required
                      checked={rating === n}
                      onChange={() => setPicked({ value: n, for: state })}
                      className="sr-only"
                    />
                    <span aria-hidden="true">★</span>
                    <span className="sr-only">
                      {n} étoile{n > 1 ? "s" : ""} : {RATING_LABELS[n]}
                    </span>
                  </label>
                ))}
              </div>
              <span className={styles.ratingLabel} aria-hidden="true">
                {RATING_LABELS[shownRating]}
              </span>
            </div>
            {err.rating && (
              <span id="review-rating-error" className={styles.error}>
                {err.rating}
              </span>
            )}
          </fieldset>

          <div className={styles.field}>
            <label htmlFor="review-comment">
              Commentaire <em aria-hidden="true">*</em>
            </label>
            <textarea
              id="review-comment"
              name="comment"
              required
              maxLength={MAX_REVIEW_COMMENT}
              placeholder="Votre véhicule, le travail réalisé, l'accueil…"
              defaultValue={v.comment}
              aria-invalid={!!err.comment}
              aria-describedby={err.comment ? "review-comment-error" : undefined}
            />
            {err.comment && (
              <span id="review-comment-error" className={styles.error}>
                {err.comment}
              </span>
            )}
          </div>

          <div id="review-status" role="alert">
            {state.status === "error" && state.message && <p className={styles.formError}>{state.message}</p>}
          </div>

          <div className={styles.formFoot}>
            <small>Votre avis est publié tout de suite, avec votre nom.</small>
            <div className={styles.formButtons}>
              <button type="button" className="btn btn-ghost" onClick={() => setOpenedFor(null)}>
                Annuler
              </button>
              <button type="submit" className="btn btn-primary" disabled={pending}>
                {pending ? "Publication…" : "Publier mon avis"}
              </button>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}
