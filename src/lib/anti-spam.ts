/*
 * Anti-robots des formulaires publics (contact, avis), sans captcha :
 *  - un champ piège invisible qu'un humain ne remplit jamais ;
 *  - une durée minimale entre l'ouverture du formulaire et l'envoi.
 * Un robot repéré reçoit un faux « merci » : il ne sait pas qu'il a été bloqué.
 *
 * La durée est mesurée entièrement dans le navigateur (heure d'envoi − heure d'ouverture, même horloge).
 * Avant, l'heure d'ouverture de l'appareil était comparée à l'heure du serveur : un appareil à l'heure
 * un peu en avance semblait envoyer trop vite, et les messages de vrais visiteurs étaient jetés sans bruit.
 */

/** Champ piège. Nom sans rapport avec un champ connu, pour que l'autoremplissage ne le touche pas. */
export const HONEYPOT_FIELD = "zx_check";
/** Durée de remplissage en millisecondes, ajoutée par le navigateur au moment de l'envoi. */
export const ELAPSED_FIELD = "elapsedMs";
/** En dessous, l'envoi est jugé trop rapide pour un humain. */
export const MIN_FILL_TIME_MS = 3000;

/** Raison de considérer l'envoi comme un robot, ou null pour un visiteur normal. */
export function botReason(formData: FormData): string | null {
  if (String(formData.get(HONEYPOT_FIELD) ?? "") !== "") return "champ piège rempli";
  const raw = formData.get(ELAPSED_FIELD);
  // Sans durée (navigateur très ancien, JavaScript coupé) : on laisse passer, le champ piège suffit
  if (raw === null || raw === "") return null;
  const elapsed = Number(raw);
  if (Number.isFinite(elapsed) && elapsed >= 0 && elapsed < MIN_FILL_TIME_MS) return "envoi trop rapide";
  return null;
}

/** Côté navigateur : ajoute la durée de remplissage aux données envoyées. */
export function withElapsed(formData: FormData, openedAt: number): FormData {
  formData.set(ELAPSED_FIELD, String(Math.max(0, Date.now() - openedAt)));
  return formData;
}
