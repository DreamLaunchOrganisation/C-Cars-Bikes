import type { IconName } from "@/components/ui/Icon";

/**
 * Icônes des 4 cartes « Services », dans l'ordre d'affichage.
 * Leurs titres et textes sont modifiables dans l'admin : voir services.card1 … card4 dans src/lib/texts.ts.
 */
export const serviceIcons = [
  { card: "card1", icon: "tire" },
  { card: "card2", icon: "bolt" },
  { card: "card3", icon: "chart" },
  { card: "card4", icon: "carburetor" },
] as const satisfies readonly { card: string; icon: IconName }[];
