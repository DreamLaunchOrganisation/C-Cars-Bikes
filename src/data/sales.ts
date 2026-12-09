import type { IconName } from "@/components/ui/Icon";
import type { SaleCategory } from "@/lib/content/schema";

/**
 * Catégories de la section « Vente » (les annonces sont gérées depuis l'admin).
 * Leurs sous-titres sont modifiables dans l'admin : voir sales.<catégorie>.subtitle dans src/lib/texts.ts.
 */
export const saleCategories: { slug: SaleCategory; title: string; icon: IconName }[] = [
  { slug: "autos", title: "Autos", icon: "car" },
  { slug: "motos", title: "Motos", icon: "motorbike" },
  { slug: "pieces", title: "Pièces", icon: "engine" },
  { slug: "divers", title: "Divers", icon: "helmet" },
];

export const saleCategoryTitle = (slug: SaleCategory) => saleCategories.find((c) => c.slug === slug)?.title ?? slug;
