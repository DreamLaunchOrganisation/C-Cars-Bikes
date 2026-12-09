import "server-only";
import { del, get, list, put } from "@vercel/blob";
import { isBlobUrl } from "@/lib/admin/blob-url";
import { defaultContent } from "./defaults";
import { siteContentSchema, type Img, type SiteContent } from "./schema";

/*
 * Chaque enregistrement crée un nouveau fichier content/<horodatage>.json au lieu d'écraser
 * le même : sur un store public, le CDN de Vercel Blob peut servir un fichier écrasé dans son
 * ancienne version pendant ~60 s (et `useCache: false` n'agit que sur les stores privés).
 * Une adresse neuve n'est jamais périmée. La version la plus récente est trouvée par `list`,
 * qui interroge l'API (pas le CDN). Les dernières versions servent de sauvegardes.
 */
const VERSIONS_PREFIX = "content/";
/** Ancien emplacement unique, lu tant qu'aucune version n'a été enregistrée. */
const LEGACY_PATH = "content.json";
/** Versions gardées (la plus récente + des sauvegardes). */
export const KEPT_VERSIONS = 20;

/** Nom triable dans l'ordre chronologique (horodatage sur 15 chiffres). */
const versionPath = (now: number) => `${VERSIONS_PREFIX}${String(now).padStart(15, "0")}.json`;

/** Versions enregistrées, de la plus récente à la plus ancienne. */
async function listVersions() {
  const { blobs } = await list({ prefix: VERSIONS_PREFIX, limit: 1000 });
  return blobs.toSorted((a, b) => b.pathname.localeCompare(a.pathname));
}

export class StorageNotConfiguredError extends Error {
  constructor() {
    super("Stockage non configuré (BLOB_READ_WRITE_TOKEN manquant).");
  }
}

/** Contenu enregistré illisible : on refuse de le modifier pour ne pas écraser le contenu. */
export class ContentCorruptedError extends Error {
  constructor() {
    super("Le contenu enregistré est illisible ou invalide : modification annulée pour ne rien écraser. Contactez le développeur.");
  }
}

export function isStorageConfigured(): boolean {
  return !!process.env.BLOB_READ_WRITE_TOKEN;
}

/** Valide un contenu brut ; en cas de problème, revient au contenu par défaut (jamais de page cassée). */
export function parseContent(raw: unknown): SiteContent {
  let data = raw;
  if (typeof raw === "string") {
    try {
      data = JSON.parse(raw);
    } catch (error) {
      console.error("[content] contenu enregistré illisible, contenu par défaut utilisé :", error);
      return defaultContent;
    }
  }
  const result = siteContentSchema.safeParse(data);
  if (!result.success) {
    console.error("[content] contenu enregistré invalide, contenu par défaut utilisé :", result.error.issues);
    return defaultContent;
  }
  return result.data;
}

/**
 * Les images du dépôt (contenu par défaut) sont enregistrées avec leur URL de build,
 * qui peut changer d'un déploiement à l'autre : on les rattache à leur version actuelle.
 */
function withCurrentRepoImages(content: SiteContent): SiteContent {
  const partnerLogos = new Map(defaultContent.partners.map((p) => [p.id, p.logo]));
  const defaultClients = new Map(defaultContent.clients.map((c) => [c.id, c]));
  return {
    ...content,
    partners: content.partners.map((p) =>
      !isBlobUrl(p.logo.src) && partnerLogos.has(p.id) ? { ...p, logo: partnerLogos.get(p.id)! } : p,
    ),
    clients: content.clients.map((stored) => {
      const repo = defaultClients.get(stored.id);
      if (!repo) return stored;
      // Description jamais enregistrée (contenu antérieur) : celle du dépôt. Effacée par l'admin : "" est conservé.
      const c = { ...stored, description: stored.description ?? repo.description };
      // Toutes les photos du dépôt de ce véhicule, par nom : la principale peut avoir été échangée
      // avec une autre depuis l'admin (★), chacune est donc rattachée par son nom, pas par sa place
      const repoImages = new Map([repo.image, ...(repo.extras ?? [])].map((img) => [repoImageKey(img.src), img]));
      const current = (img: Img) => (isBlobUrl(img.src) ? img : (repoImages.get(repoImageKey(img.src)) ?? img));
      const image = current(c.image);
      // Pas encore de photos supplémentaires enregistrées : on reprend celles du dépôt
      if (c.extras === undefined) return { ...c, image, extras: repo.extras };
      return { ...c, image, extras: c.extras.map(current) };
    }),
  };
}

/**
 * Nom stable d'une image du dépôt, sans l'empreinte ajoutée au build
 * (« /_next/static/media/photo-2.a1b2c3.jpg » → « photo-2 »).
 */
export function repoImageKey(src: string): string {
  return (src.split("/").pop() ?? src).split(".")[0];
}

/**
 * Dernière version enregistrée, lue à la source (sans le cache du CDN).
 * En mode strict (avant une écriture), un fichier invalide lève une erreur au lieu de revenir
 * au contenu par défaut, pour ne jamais écraser le contenu du gérant.
 */
export async function readStoredContent({ strict = false } = {}): Promise<SiteContent> {
  if (!isStorageConfigured()) return defaultContent;
  const [latest] = await listVersions();
  const file = await get(latest?.url ?? LEGACY_PATH, { access: "public" });
  if (!file || file.statusCode !== 200) return defaultContent;
  const text = await new Response(file.stream).text();

  if (strict) {
    let data: unknown;
    try {
      data = JSON.parse(text);
    } catch {
      throw new ContentCorruptedError();
    }
    const result = siteContentSchema.safeParse(data);
    if (!result.success) throw new ContentCorruptedError();
    return withCurrentRepoImages(result.data);
  }
  return withCurrentRepoImages(parseContent(text));
}

export async function writeStoredContent(content: SiteContent): Promise<void> {
  if (!isStorageConfigured()) throw new StorageNotConfiguredError();
  const valid = siteContentSchema.parse(content);
  await put(versionPath(Date.now()), JSON.stringify(valid), {
    access: "public",
    // Suffixe aléatoire : adresse impossible à deviner, et deux écritures ne se marchent jamais dessus
    addRandomSuffix: true,
    contentType: "application/json",
  });

  // Ménage : au-delà des sauvegardes gardées, les vieilles versions sont supprimées
  try {
    const old = (await listVersions()).slice(KEPT_VERSIONS);
    if (old.length > 0) await del(old.map((blob) => blob.url));
  } catch (error) {
    console.error("[content] anciennes versions non supprimées :", error);
  }
}
