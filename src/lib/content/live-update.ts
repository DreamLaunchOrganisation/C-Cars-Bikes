/*
 * Prévient les onglets du site ouverts dans le même navigateur qu'une modification
 * vient d'être enregistrée dans l'admin (« Voir le site »), pour qu'ils se mettent à jour.
 */

const CHANNEL = "carbike-content";

/** À appeler dans l'admin après un enregistrement réussi. */
export function announceContentUpdate(): void {
  if (typeof BroadcastChannel === "undefined") return;
  const channel = new BroadcastChannel(CHANNEL);
  channel.postMessage("updated");
  channel.close();
}

/** Appelle `onUpdate` à chaque modification enregistrée ; renvoie la fonction d'arrêt. */
export function onContentUpdate(onUpdate: () => void): () => void {
  if (typeof BroadcastChannel === "undefined") return () => {};
  const channel = new BroadcastChannel(CHANNEL);
  channel.onmessage = onUpdate;
  return () => channel.close();
}
