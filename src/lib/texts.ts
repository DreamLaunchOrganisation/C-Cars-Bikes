/*
 * Textes du site modifiables depuis l'admin (onglet « Textes »).
 *
 * Cette liste est la seule source : elle décrit chaque champ (libellé, longueur maximale)
 * et donne son texte par défaut, celui du site d'origine. Le contenu enregistré ne garde
 * que les textes modifiés : un texte absent, vide ou trop long reprend sa valeur par défaut.
 *
 * Volontairement absents : formulaires, menu, logo (voir la décision avec le gérant).
 */

export type TextField = {
  key: string;
  label: string;
  max: number;
  /** Retours à la ligne autorisés (titres sur deux lignes, paragraphes). */
  multiline?: boolean;
  /** Aide affichée sous le champ. */
  hint?: string;
  default: string;
};

export type TextSection = { id: string; title: string; fields: readonly TextField[] };

const NBSP = " ";
const TITLE_HINT = "Entrée pour passer à la ligne.";

export const TEXT_SECTIONS = [
  {
    id: "hero",
    title: "Accueil (haut de page)",
    fields: [
      {
        key: "hero.lead",
        label: "Texte d'accroche",
        max: 300,
        multiline: true,
        default:
          "Entretien, restauration, customisation et préparation de deux et quatre roues. Du V-twin au V12, des véhicules d'après-guerre aux technologies récentes.",
      },
      { key: "hero.ctaPrimary", label: "Bouton principal (vers le contact)", max: 40, default: "Prendre rendez-vous →" },
      { key: "hero.ctaSecondary", label: "Bouton secondaire (vers les services)", max: 40, default: "Nos services" },
    ],
  },
  {
    id: "services",
    title: "Services",
    fields: [
      { key: "services.eyebrow", label: "Petit titre (en jaune)", max: 40, default: "Services" },
      {
        key: "services.title",
        label: "Grand titre",
        max: 90,
        multiline: true,
        hint: TITLE_HINT,
        default: "Un service technique complet, axé performance",
      },
      {
        key: "services.intro",
        label: "Texte d'introduction",
        max: 400,
        multiline: true,
        default:
          "Nous disposons de tout le matériel et de l'outillage nécessaire pour la réalisation en totale autonomie des opérations d'entretien, restauration, customisation, préparation et pour la réalisation de pièces spéciales.",
      },
      { key: "services.card1.title", label: "Carte 1 : titre", max: 60, default: "Pneus auto & moto" },
      { key: "services.card1.text", label: "Carte 1 : texte", max: 160, default: "Vente et montage, route ou racing." },
      { key: "services.card2.title", label: "Carte 2 : titre", max: 60, default: "Diagnostic électrique & électronique" },
      { key: "services.card2.text", label: "Carte 2 : texte", max: 160, default: "Recherche de pannes, faisceaux, capteurs." },
      { key: "services.card3.title", label: "Carte 3 : titre", max: 60, default: "Optimisation de cartographie" },
      { key: "services.card3.text", label: "Carte 3 : texte", max: 160, default: "Reprogrammation fine de l'injection." },
      { key: "services.card4.title", label: "Carte 4 : titre", max: 60, default: "Injection → carburateur" },
      { key: "services.card4.text", label: "Carte 4 : texte", max: 160, default: "Conversion complète, réglages sur mesure." },
    ],
  },
  {
    id: "about",
    title: "L'atelier",
    fields: [
      { key: "about.eyebrow", label: "Petit titre (en jaune)", max: 40, default: "L'atelier" },
      {
        key: "about.title",
        label: "Grand titre",
        max: 90,
        multiline: true,
        hint: TITLE_HINT,
        default: "Né d'une passion pour les véhicules de caractère",
      },
      { key: "about.signature", label: "Signature (sous le titre)", max: 80, default: "Salva, fondateur & mécanicien" },
      {
        key: "about.paragraph1",
        label: "Premier paragraphe",
        max: 600,
        multiline: true,
        default:
          "C/Cars & Bikes est né de la passion de son fondateur pour les véhicules uniques et de caractère. Ici, chaque machine est traitée comme si c'était la nôtre.",
      },
      {
        key: "about.paragraph2",
        label: "Second paragraphe",
        max: 600,
        multiline: true,
        default: `Salva assure un service technique complet et axé sur les performances${NBSP}: entretien, restauration, customisation, préparation et fabrication de pièces spéciales, le tout en autonomie complète.`,
      },
      { key: "about.stat1.value", label: "Chiffre 1 : valeur", max: 12, default: "2 & 4" },
      { key: "about.stat1.label", label: "Chiffre 1 : légende", max: 40, default: "roues" },
      { key: "about.stat2.value", label: "Chiffre 2 : valeur", max: 12, default: "V2–V12" },
      { key: "about.stat2.label", label: "Chiffre 2 : légende", max: 40, default: "toutes motorisations" },
      { key: "about.stat3.value", label: "Chiffre 3 : valeur", max: 12, default: "100%" },
      { key: "about.stat3.label", label: "Chiffre 3 : légende", max: 40, default: "réalisé en atelier" },
    ],
  },
  {
    id: "sales",
    title: "Vente",
    fields: [
      { key: "sales.eyebrow", label: "Petit titre (en jaune)", max: 40, default: "Vente" },
      { key: "sales.title", label: "Grand titre", max: 90, multiline: true, hint: TITLE_HINT, default: "À vendre à l'atelier" },
      {
        key: "sales.intro",
        label: "Texte d'introduction",
        max: 300,
        multiline: true,
        default: "Véhicules sélectionnés, pièces et accessoires. Contactez-nous pour toute disponibilité.",
      },
      { key: "sales.autos.subtitle", label: "Case Autos : sous-titre", max: 40, default: "Voitures d'occasion" },
      { key: "sales.motos.subtitle", label: "Case Motos : sous-titre", max: 40, default: "Motos d'occasion" },
      { key: "sales.pieces.subtitle", label: "Case Pièces : sous-titre", max: 40, default: "Performance & oldtimers" },
      { key: "sales.divers.subtitle", label: "Case Divers : sous-titre", max: 40, default: "Accessoires & équipement" },
    ],
  },
  {
    id: "clients",
    title: "Nos clients",
    fields: [
      { key: "clients.eyebrow", label: "Petit titre (en jaune)", max: 40, default: "Nos clients" },
      { key: "clients.title", label: "Grand titre", max: 90, multiline: true, hint: TITLE_HINT, default: "Passés par l'atelier" },
    ],
  },
  {
    id: "reviews",
    title: "Avis",
    fields: [
      {
        key: "reviews.title",
        label: "Grand titre",
        max: 90,
        multiline: true,
        hint: TITLE_HINT,
        default: "Ils nous ont confié leur véhicule",
      },
      {
        key: "reviews.intro",
        label: "Texte sous la note moyenne",
        max: 250,
        multiline: true,
        default: "Découvrez les avis de nos clients et partagez votre expérience à votre tour.",
      },
      {
        key: "reviews.empty",
        label: "Texte quand il n'y a encore aucun avis",
        max: 250,
        multiline: true,
        default: "Soyez le premier à partager votre expérience !",
      },
    ],
  },
  {
    id: "contact",
    title: "Contact",
    fields: [
      { key: "contact.eyebrow", label: "Petit titre (en jaune)", max: 40, default: "Contact" },
      {
        key: "contact.title",
        label: "Grand titre",
        max: 90,
        multiline: true,
        hint: TITLE_HINT,
        default: `Une question${NBSP}?\nUn projet${NBSP}?`,
      },
      {
        key: "contact.intro",
        label: "Texte d'introduction",
        max: 300,
        multiline: true,
        default: `Décrivez votre véhicule et votre demande, joignez une photo si besoin${NBSP}: on vous recontacte rapidement.`,
      },
      { key: "contact.formTitle", label: "Titre du formulaire", max: 40, default: "Formulaire de contact" },
      { key: "contact.hoursTitle", label: "Titre des horaires", max: 40, default: "Horaires" },
      { key: "contact.infoTitle", label: "Titre des coordonnées", max: 40, default: "Coordonnées" },
    ],
  },
  {
    id: "seo",
    title: "Google (référencement)",
    fields: [
      {
        key: "seo.description",
        label: "Description du site dans les résultats Google",
        max: 300,
        multiline: true,
        hint: "Google affiche environ les 155 premiers caractères. Elle peut mettre quelques jours à changer chez Google.",
        default:
          "C/Cars & Bikes, atelier auto et moto à Trazegnies : entretien, restauration, customisation, préparation, carburateurs Weber et Dell'Orto, cartographie et pneus.",
      },
    ],
  },
] as const satisfies readonly TextSection[];

export type TextSectionId = (typeof TEXT_SECTIONS)[number]["id"];
export type TextKey = (typeof TEXT_SECTIONS)[number]["fields"][number]["key"];
export type Texts = Record<TextKey, string>;

/** Les rubriques, typées simplement (pour les boucles de l'admin et des tests). */
export const textSections: readonly TextSection[] = TEXT_SECTIONS;
export const TEXT_FIELDS: readonly TextField[] = textSections.flatMap((s) => s.fields);
const ALL_FIELDS = TEXT_FIELDS;

/** Textes par défaut (ceux du site d'origine). */
export const DEFAULT_TEXTS = Object.fromEntries(ALL_FIELDS.map((f) => [f.key, f.default])) as Texts;

/** Nettoie une saisie : fins de ligne uniformes, espaces autour retirés, une seule ligne si le champ l'exige. */
export function normalizeText(value: string, multiline = false): string {
  const text = value.replace(/\r\n?/g, "\n").trim();
  return multiline ? text.replace(/\n{3,}/g, "\n\n") : text.replace(/\s*\n\s*/g, " ");
}

/** Textes à afficher : ceux enregistrés quand ils sont valides, sinon ceux par défaut. */
export function resolveTexts(stored: Record<string, string> | undefined): Texts {
  const texts = { ...DEFAULT_TEXTS };
  if (!stored) return texts;
  for (const field of ALL_FIELDS) {
    const value = stored[field.key];
    if (typeof value !== "string") continue;
    const text = normalizeText(value, field.multiline);
    if (text && text.length <= field.max) texts[field.key as TextKey] = text;
  }
  return texts;
}

export class InvalidTextError extends Error {}

/**
 * Applique les textes d'une rubrique saisis dans l'admin aux textes enregistrés.
 * Chaque champ de la rubrique est obligatoire ; un texte identique à l'original n'est pas stocké.
 */
export function applySectionTexts(
  stored: Record<string, string> | undefined,
  sectionId: string,
  values: Record<string, unknown>,
): Record<string, string> {
  const section = TEXT_SECTIONS.find((s) => s.id === sectionId);
  if (!section) throw new InvalidTextError("Rubrique inconnue : rechargez la page.");
  const next = { ...stored };
  for (const field of section.fields as readonly TextField[]) {
    const raw = values?.[field.key];
    if (typeof raw !== "string") throw new InvalidTextError("Données invalides : rechargez la page.");
    const text = normalizeText(raw, field.multiline);
    if (!text) throw new InvalidTextError(`« ${field.label} » ne peut pas être vide.`);
    if (text.length > field.max) throw new InvalidTextError(`« ${field.label} » : ${field.max} caractères maximum.`);
    if (text === field.default) delete next[field.key];
    else next[field.key] = text;
  }
  return next;
}
