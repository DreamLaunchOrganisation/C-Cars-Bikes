"use server";

import { randomUUID } from "node:crypto";
import { del } from "@vercel/blob";
import { ZodError } from "zod";
import { isBlobUrl } from "@/lib/admin/blob-url";
import { requireAdmin, UnauthorizedError } from "@/lib/admin/session";
import { mutateContent } from "@/lib/content";
import { appendItem, moveItem, removeItem, updateItem } from "@/lib/content/list-ops";
import { ContentCorruptedError, StorageNotConfiguredError } from "@/lib/content/store";
import { refreshReviews } from "@/lib/reviews";
import { applySectionTexts, InvalidTextError } from "@/lib/texts";
import { deleteReview, isReviewId } from "@/lib/reviews/store";
import {
  clientPhotoSchema,
  contactSchema,
  imgSchema,
  openingHoursSchema,
  partnerSchema,
  saleItemSchema,
  type ClientCategory,
  type ClientPhoto,
  type Contact,
  type DayHours,
  type Img,
  type SaleCategory,
  type SaleItem,
} from "@/lib/content/schema";

/*
 * Actions de l'espace d'administration. Chacune vérifie la session elle-même
 * (ne jamais se fier au seul proxy), valide ses entrées, relit le contenu,
 * applique sa modification puis rafraîchit le site.
 */

export type ActionResult = { ok: true } | { ok: false; error: string };
type Direction = -1 | 1;

class InvalidInputError extends Error {}

/** Exécute une modification protégée et traduit les erreurs en message pour l'interface. */
async function run(change: () => Promise<void>): Promise<ActionResult> {
  try {
    await requireAdmin();
    await change();
    return { ok: true };
  } catch (error) {
    if (
      error instanceof UnauthorizedError ||
      error instanceof InvalidInputError ||
      error instanceof InvalidTextError ||
      error instanceof StorageNotConfiguredError ||
      error instanceof ContentCorruptedError
    ) {
      return { ok: false, error: error.message };
    }
    if (error instanceof ZodError) return { ok: false, error: error.issues[0]?.message ?? "Données invalides." };
    console.error("[admin] Échec de l'action :", error);
    return { ok: false, error: "Une erreur est survenue, réessayez." };
  }
}

/** L'image doit avoir été envoyée dans notre store Blob (refuse toute URL forgée). */
function checkImage(img: Img): Img {
  const valid = imgSchema.parse(img);
  if (!isBlobUrl(valid.src)) throw new InvalidInputError("Image invalide : renvoyez la photo.");
  return valid;
}

function checkDirection(direction: number): Direction {
  if (direction !== -1 && direction !== 1) throw new InvalidInputError("Déplacement invalide.");
  return direction;
}

/** Supprime une image envoyée (jamais une image du dépôt). Un échec n'annule pas la suppression. */
async function deleteImage(src: string | undefined) {
  if (!src || !isBlobUrl(src)) return;
  try {
    await del(src);
  } catch (error) {
    console.error("[admin] Image non supprimée du stockage :", src, error);
  }
}

const sameCategory = <T extends { category: string }>(a: T, b: T) => a.category === b.category;

/* --- Bandeau (logos partenaires) ---------------------------------------- */

export async function addPartner(input: { name: string; logo: Img }): Promise<ActionResult> {
  return run(async () => {
    const partner = partnerSchema.parse({ id: randomUUID(), name: input.name, logo: checkImage(input.logo) });
    await mutateContent((c) => ({ ...c, partners: appendItem(c.partners, partner) }));
  });
}

export async function removePartner(id: string): Promise<ActionResult> {
  return run(async () => {
    let src: string | undefined;
    await mutateContent((c) => {
      src = c.partners.find((p) => p.id === id)?.logo.src;
      return { ...c, partners: removeItem(c.partners, id) };
    });
    await deleteImage(src);
  });
}

/** Renomme un logo (sur le site, le nom n'est lu que par les lecteurs d'écran). */
export async function renamePartner(id: string, name: string): Promise<ActionResult> {
  return run(async () => {
    const valid = partnerSchema.pick({ name: true }).parse({ name });
    await mutateContent((c) => {
      if (!c.partners.some((p) => p.id === id)) throw new InvalidInputError("Ce logo n'existe plus : rechargez la page.");
      return { ...c, partners: updateItem(c.partners, id, valid) };
    });
  });
}

/** Masque ou réaffiche un logo sur le site (il reste dans l'admin). */
export async function setPartnerHidden(id: string, hidden: boolean): Promise<ActionResult> {
  return run(async () => {
    if (typeof hidden !== "boolean") throw new InvalidInputError("Valeur invalide.");
    await mutateContent((c) => {
      if (!c.partners.some((p) => p.id === id)) throw new InvalidInputError("Ce logo n'existe plus : rechargez la page.");
      return { ...c, partners: updateItem(c.partners, id, { hidden }) };
    });
  });
}

export async function movePartner(id: string, direction: Direction): Promise<ActionResult> {
  return run(async () => {
    const dir = checkDirection(direction);
    await mutateContent((c) => ({ ...c, partners: moveItem(c.partners, id, dir) }));
  });
}

/* --- Nos clients -------------------------------------------------------- */

export async function addClientPhoto(input: {
  title: string;
  category: ClientCategory;
  description?: string;
  /** Photo au premier plan. */
  image: Img;
  /** Autres photos du véhicule, envoyées en même temps. */
  extras?: Img[];
}): Promise<ActionResult> {
  return run(async () => {
    // Champs repris un à un : chaque image doit venir de notre store Blob
    const photo = clientPhotoSchema.parse({
      id: randomUUID(),
      title: input.title,
      category: input.category,
      description: input.description,
      image: checkImage(input.image),
      extras: Array.isArray(input.extras) && input.extras.length > 0 ? input.extras.map(checkImage) : undefined,
    });
    await mutateContent((c) => ({ ...c, clients: appendItem(c.clients, photo) }));
  });
}

/** Met une autre photo du véhicule au premier plan ; l'ancienne photo principale prend sa place. */
export async function setClientMainPhoto(id: string, src: string): Promise<ActionResult> {
  return run(async () => {
    await mutateContent((c) => {
      const photo = c.clients.find((p) => p.id === id);
      if (!photo) throw new InvalidInputError("Ce véhicule n'existe plus : rechargez la page.");
      const extras = photo.extras ?? [];
      const index = extras.findIndex((img) => img.src === src);
      if (index === -1) throw new InvalidInputError("Cette photo n'existe plus : rechargez la page.");
      const swapped = extras.with(index, photo.image);
      return { ...c, clients: updateItem<ClientPhoto>(c.clients, id, { image: extras[index], extras: swapped }) };
    });
  });
}

export async function updateClientPhoto(
  id: string,
  patch: { title: string; category: ClientCategory; description: string },
): Promise<ActionResult> {
  return run(async () => {
    const valid = clientPhotoSchema.pick({ title: true, category: true, description: true }).required().parse(patch);
    await mutateContent((c) => ({ ...c, clients: updateItem<ClientPhoto>(c.clients, id, valid) }));
  });
}

export async function removeClientPhoto(id: string): Promise<ActionResult> {
  return run(async () => {
    let srcs: string[] = [];
    await mutateContent((c) => {
      const photo = c.clients.find((p) => p.id === id);
      srcs = photo ? [photo.image.src, ...(photo.extras ?? []).map((img) => img.src)] : [];
      return { ...c, clients: removeItem(c.clients, id) };
    });
    await Promise.all(srcs.map(deleteImage));
  });
}

/** Ajoute des photos supplémentaires (même véhicule) à la suite de celles existantes. */
export async function addClientExtras(id: string, images: Img[]): Promise<ActionResult> {
  return run(async () => {
    if (images.length === 0) throw new InvalidInputError("Choisissez au moins une photo.");
    const valid = images.map(checkImage);
    await mutateContent((c) => {
      const photo = c.clients.find((p) => p.id === id);
      if (!photo) return c;
      const extras = clientPhotoSchema.shape.extras.parse([...(photo.extras ?? []), ...valid]);
      return { ...c, clients: updateItem<ClientPhoto>(c.clients, id, { extras }) };
    });
  });
}

/** Retire une photo supplémentaire d'un véhicule. */
export async function removeClientExtra(id: string, src: string): Promise<ActionResult> {
  return run(async () => {
    let removed: string | undefined;
    await mutateContent((c) => {
      const extras = c.clients.find((p) => p.id === id)?.extras;
      if (!extras?.some((img) => img.src === src)) return c;
      removed = src;
      return { ...c, clients: updateItem<ClientPhoto>(c.clients, id, { extras: extras.filter((img) => img.src !== src) }) };
    });
    await deleteImage(removed);
  });
}

export async function moveClientPhoto(id: string, direction: Direction): Promise<ActionResult> {
  return run(async () => {
    const dir = checkDirection(direction);
    await mutateContent((c) => ({ ...c, clients: moveItem(c.clients, id, dir, sameCategory) }));
  });
}

/* --- Vente -------------------------------------------------------------- */

/** Sans `image`, l'annonce affiche le dessin par défaut de sa catégorie (et n'a pas d'autres photos). */
export async function addSaleItem(input: {
  category: SaleCategory;
  description: string;
  image?: Img;
  /** Autres photos de l'article, envoyées en même temps. */
  extras?: Img[];
}): Promise<ActionResult> {
  return run(async () => {
    const image = input.image ? checkImage(input.image) : undefined;
    const extras = image && Array.isArray(input.extras) && input.extras.length > 0 ? input.extras.map(checkImage) : undefined;
    const item = saleItemSchema.parse({
      id: randomUUID(),
      category: input.category,
      description: input.description,
      image,
      extras,
    });
    await mutateContent((c) => ({ ...c, sales: appendItem(c.sales, item) }));
  });
}

/**
 * Change la photo principale d'une annonce (les autres sont gardées), ou la retire (`null`)
 * pour revenir au dessin de la catégorie : les autres photos sont alors supprimées aussi.
 */
export async function setSaleImage(id: string, image: Img | null): Promise<ActionResult> {
  return run(async () => {
    const valid = image === null ? undefined : checkImage(image);
    let removed: string[] = [];
    await mutateContent((c) => {
      const item = findSale(c.sales, id);
      removed = item.image && item.image.src !== valid?.src ? [item.image.src] : [];
      // Sans photo : les clés sont retirées (pas de « image: undefined » dans le contenu enregistré)
      const next: SaleItem = { ...item, image: valid };
      if (!valid) {
        removed.push(...(item.extras ?? []).map((img) => img.src));
        delete next.image;
        delete next.extras;
      }
      return { ...c, sales: c.sales.map((s) => (s.id === id ? next : s)) };
    });
    await Promise.all(removed.map(deleteImage));
  });
}

/** Met une autre photo de l'article au premier plan ; l'ancienne photo principale prend sa place. */
export async function setSaleMainPhoto(id: string, src: string): Promise<ActionResult> {
  return run(async () => {
    await mutateContent((c) => {
      const item = findSale(c.sales, id);
      const extras = item.extras ?? [];
      const index = extras.findIndex((img) => img.src === src);
      if (!item.image || index === -1) throw new InvalidInputError("Cette photo n'existe plus : rechargez la page.");
      const swapped = extras.with(index, item.image);
      return { ...c, sales: updateItem<SaleItem>(c.sales, id, { image: extras[index], extras: swapped }) };
    });
  });
}

/** Ajoute des photos à une annonce qui a déjà sa propre photo principale. */
export async function addSaleExtras(id: string, images: Img[]): Promise<ActionResult> {
  return run(async () => {
    if (!Array.isArray(images) || images.length === 0) throw new InvalidInputError("Choisissez au moins une photo.");
    const valid = images.map(checkImage);
    await mutateContent((c) => {
      const item = findSale(c.sales, id);
      if (!item.image) throw new InvalidInputError("Mettez d'abord une photo principale à cette annonce.");
      const extras = saleItemSchema.shape.extras.parse([...(item.extras ?? []), ...valid]);
      return { ...c, sales: updateItem<SaleItem>(c.sales, id, { extras }) };
    });
  });
}

/** Retire une photo supplémentaire d'une annonce. */
export async function removeSaleExtra(id: string, src: string): Promise<ActionResult> {
  return run(async () => {
    let removed: string | undefined;
    await mutateContent((c) => {
      const extras = c.sales.find((s) => s.id === id)?.extras;
      if (!extras?.some((img) => img.src === src)) return c;
      removed = src;
      return { ...c, sales: updateItem<SaleItem>(c.sales, id, { extras: extras.filter((img) => img.src !== src) }) };
    });
    await deleteImage(removed);
  });
}

function findSale(sales: SaleItem[], id: string): SaleItem {
  const item = sales.find((s) => s.id === id);
  if (!item) throw new InvalidInputError("Cette annonce n'existe plus : rechargez la page.");
  return item;
}

export async function updateSaleItem(
  id: string,
  patch: { category: SaleCategory; description: string },
): Promise<ActionResult> {
  return run(async () => {
    const valid = saleItemSchema.pick({ category: true, description: true }).parse(patch);
    await mutateContent((c) => ({ ...c, sales: updateItem(c.sales, id, valid) }));
  });
}

export async function removeSaleItem(id: string): Promise<ActionResult> {
  return run(async () => {
    let srcs: string[] = [];
    await mutateContent((c) => {
      const item = c.sales.find((s) => s.id === id);
      srcs = item?.image ? [item.image.src, ...(item.extras ?? []).map((img) => img.src)] : [];
      return { ...c, sales: removeItem(c.sales, id) };
    });
    await Promise.all(srcs.map(deleteImage));
  });
}

export async function moveSaleItem(id: string, direction: Direction): Promise<ActionResult> {
  return run(async () => {
    const dir = checkDirection(direction);
    await mutateContent((c) => ({ ...c, sales: moveItem(c.sales, id, dir) }));
  });
}

/* --- Coordonnées et horaires ------------------------------------------- */

export async function saveContact(contact: Contact, openingHours: DayHours[]): Promise<ActionResult> {
  return run(async () => {
    const validContact = contactSchema.parse(contact);
    const validHours = openingHoursSchema.parse(openingHours);
    await mutateContent((c) => ({ ...c, contact: validContact, openingHours: validHours }));
  });
}

/* --- Textes du site ----------------------------------------------------- */

/** Enregistre les textes d'une rubrique (voir src/lib/texts.ts). */
export async function saveTexts(sectionId: string, values: Record<string, string>): Promise<ActionResult> {
  return run(async () => {
    await mutateContent((c) => {
      const texts = applySectionTexts(c.texts, sectionId, values);
      return { ...c, texts };
    });
  });
}

/* --- Avis des visiteurs ------------------------------------------------- */

export async function removeReview(id: string): Promise<ActionResult> {
  return run(async () => {
    if (typeof id !== "string" || !isReviewId(id)) throw new InvalidInputError("Avis introuvable : rechargez la page.");
    await deleteReview(id);
    refreshReviews();
  });
}
