"use client";

import { useSyncExternalStore } from "react";

/*
 * Avis que le visiteur vient de publier : le formulaire l'annonce, la liste (rafraîchie juste après)
 * défile jusqu'à lui et le met en évidence. L'annonce est gardée jusqu'à ce que la liste l'ait montré :
 * pour le tout premier avis, la liste n'existe pas encore au moment de l'envoi.
 */
let publishedId: string | null = null;
const listeners = new Set<() => void>();

function emit() {
  for (const listener of listeners) listener();
}

export function announcePublished(id: string): void {
  publishedId = id;
  emit();
}

export function clearPublished(): void {
  publishedId = null;
  emit();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function usePublishedId(): string | null {
  return useSyncExternalStore(
    subscribe,
    () => publishedId,
    () => null,
  );
}
