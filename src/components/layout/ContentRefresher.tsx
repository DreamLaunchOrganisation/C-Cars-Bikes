"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { onContentUpdate } from "@/lib/content/live-update";

/**
 * Site ouvert dans un autre onglet pendant que le gérant modifie l'admin :
 * le contenu se met à jour tout seul, sans recharger la page ni perdre la position.
 */
export function ContentRefresher() {
  const router = useRouter();
  useEffect(() => onContentUpdate(() => router.refresh()), [router]);
  return null;
}
