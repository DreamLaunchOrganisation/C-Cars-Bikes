import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@vercel/blob", () => ({ get: vi.fn(), put: vi.fn(), list: vi.fn(), del: vi.fn() }));

import { del, get, list, put } from "@vercel/blob";
import { defaultContent } from "./defaults";
import { KEPT_VERSIONS, parseContent, readStoredContent, repoImageKey, StorageNotConfiguredError, writeStoredContent } from "./store";

const streamOf = (text: string) => new Response(text).body!;

/** Versions enregistrées, telles que `list` les renvoie (ordre quelconque). */
const versions = (...stamps: number[]) => ({
  blobs: stamps.map((t) => {
    const pathname = `content/${String(t).padStart(15, "0")}-x${t}.json`;
    return { pathname, url: `https://abc.public.blob.vercel-storage.com/${pathname}` };
  }),
});

// Par défaut : aucune version enregistrée
beforeEach(() => vi.mocked(list).mockResolvedValue(versions() as never));

describe("parseContent", () => {
  beforeEach(() => vi.spyOn(console, "error").mockImplementation(() => {}));
  afterEach(() => vi.restoreAllMocks());

  it("renvoie le contenu par défaut pour un objet invalide", () => {
    expect(parseContent({})).toEqual(defaultContent);
  });

  it("renvoie le contenu par défaut pour un JSON illisible", () => {
    expect(parseContent("{")).toEqual(defaultContent);
  });

  it("garde un contenu valide", () => {
    const content = { ...defaultContent, sales: [] };
    expect(parseContent(JSON.stringify(content))).toEqual(content);
  });
});

describe("readStoredContent", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.mocked(get).mockReset();
  });

  it("renvoie le contenu par défaut sans jeton, sans appeler Blob", async () => {
    vi.stubEnv("BLOB_READ_WRITE_TOKEN", "");
    await expect(readStoredContent()).resolves.toEqual(defaultContent);
    expect(get).not.toHaveBeenCalled();
  });

  it("renvoie le contenu par défaut quand rien n'a encore été enregistré", async () => {
    vi.stubEnv("BLOB_READ_WRITE_TOKEN", "test");
    vi.mocked(get).mockResolvedValue(null);
    await expect(readStoredContent()).resolves.toEqual(defaultContent);
  });

  it("lit la version la plus récente", async () => {
    vi.stubEnv("BLOB_READ_WRITE_TOKEN", "test");
    vi.mocked(list).mockResolvedValue(versions(1000, 3000, 2000) as never);
    const stored = { ...defaultContent, contact: { phoneDisplay: "0471 00 00 00", email: "a@b.be" } };
    vi.mocked(get).mockResolvedValue({ statusCode: 200, stream: streamOf(JSON.stringify(stored)) } as never);
    await expect(readStoredContent()).resolves.toEqual(stored);
    expect(get).toHaveBeenCalledWith(versions(3000).blobs[0].url, expect.objectContaining({ access: "public" }));
  });

  it("lit l'ancien content.json tant qu'aucune version n'existe", async () => {
    vi.stubEnv("BLOB_READ_WRITE_TOKEN", "test");
    vi.mocked(get).mockResolvedValue(null);
    await readStoredContent();
    expect(get).toHaveBeenCalledWith("content.json", expect.objectContaining({ access: "public" }));
  });
});

describe("photos supplémentaires des véhicules", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.mocked(get).mockReset();
  });

  const withExtras = defaultContent.clients.find((c) => (c.extras ?? []).length > 0)!;
  const blobImg = { src: "https://abc.public.blob.vercel-storage.com/uploads/clients/x.jpg", width: 800, height: 600 };
  const readWith = async (clients: unknown[]) => {
    vi.stubEnv("BLOB_READ_WRITE_TOKEN", "test");
    const stored = { ...defaultContent, clients };
    vi.mocked(get).mockResolvedValue({ statusCode: 200, stream: streamOf(JSON.stringify(stored)) } as never);
    return (await readStoredContent()).clients.find((c) => c.id === withExtras.id)!;
  };

  it("reprend les photos du dépôt pour un content.json enregistré avant la fonctionnalité", async () => {
    const legacy = defaultContent.clients.map((c) => ({ ...c, extras: undefined }));
    expect((await readWith(legacy)).extras).toEqual(withExtras.extras);
  });

  it("respecte les photos retirées ou ajoutées depuis l'admin", async () => {
    const [, ...kept] = withExtras.extras!;
    const clients = defaultContent.clients.map((c) => (c.id === withExtras.id ? { ...c, extras: [...kept, blobImg] } : c));
    expect((await readWith(clients)).extras).toEqual([...kept, blobImg]);
  });

  it("rattache une photo du dépôt à son URL du build actuel", async () => {
    const first = withExtras.extras![0];
    const old = { ...first, src: first.src.replace(/.[^./]+(.w+)$/, ".ancienbuild$1") };
    const clients = defaultContent.clients.map((c) => (c.id === withExtras.id ? { ...c, extras: [old] } : c));
    expect((await readWith(clients)).extras).toEqual([first]);
  });

  it("garde la photo du dépôt mise au premier plan depuis l'admin (★)", async () => {
    const [first, ...rest] = withExtras.extras!;
    const swapped = { ...withExtras, image: first, extras: [withExtras.image, ...rest] };
    const clients = defaultContent.clients.map((c) => (c.id === withExtras.id ? swapped : c));
    const read = await readWith(clients);
    expect(read.image).toEqual(first);
    expect(read.extras).toEqual([withExtras.image, ...rest]);
  });

  it("rattache la photo principale du dépôt à son URL du build actuel", async () => {
    const old = { ...withExtras.image, src: withExtras.image.src.replace(/\.[^./]+(\.\w+)$/, ".ancienbuild$1") };
    const clients = defaultContent.clients.map((c) => (c.id === withExtras.id ? { ...c, image: old } : c));
    expect((await readWith(clients)).image).toEqual(withExtras.image);
  });

  it("reprend la description du dépôt si elle n'a jamais été enregistrée, garde celle effacée", async () => {
    const described = defaultContent.clients.find((c) => c.description)!;
    vi.stubEnv("BLOB_READ_WRITE_TOKEN", "test");
    const legacy = { ...defaultContent, clients: defaultContent.clients.map((c) => ({ ...c, description: undefined })) };
    vi.mocked(get).mockResolvedValue({ statusCode: 200, stream: streamOf(JSON.stringify(legacy)) } as never);
    expect((await readStoredContent()).clients.find((c) => c.id === described.id)!.description).toBe(described.description);

    const cleared = { ...defaultContent, clients: defaultContent.clients.map((c) => ({ ...c, description: "" })) };
    vi.mocked(get).mockResolvedValue({ statusCode: 200, stream: streamOf(JSON.stringify(cleared)) } as never);
    expect((await readStoredContent()).clients.find((c) => c.id === described.id)!.description).toBe("");
  });

  it("donne un nom stable aux images du dépôt", () => {
    expect(repoImageKey("/_next/static/media/harley-sportster-custom-2.3lx6cy0rpmw_f.jpg")).toBe("harley-sportster-custom-2");
  });
});

describe("writeStoredContent", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.mocked(put).mockReset();
    vi.mocked(del).mockReset();
  });

  it("refuse un contenu invalide sans écrire", async () => {
    vi.stubEnv("BLOB_READ_WRITE_TOKEN", "test");
    const invalid = { ...defaultContent, contact: { phoneDisplay: "1", email: "x" } };
    await expect(writeStoredContent(invalid)).rejects.toThrow();
    expect(put).not.toHaveBeenCalled();
  });

  it("refuse d'écrire sans jeton", async () => {
    vi.stubEnv("BLOB_READ_WRITE_TOKEN", "");
    await expect(writeStoredContent(defaultContent)).rejects.toBeInstanceOf(StorageNotConfiguredError);
  });

  it("écrit une nouvelle version au lieu d'écraser (le CDN ne peut pas la servir périmée)", async () => {
    vi.stubEnv("BLOB_READ_WRITE_TOKEN", "test");
    await writeStoredContent(defaultContent);
    expect(put).toHaveBeenCalledWith(
      expect.stringMatching(/^content\/\d{15}\.json$/),
      expect.any(String),
      expect.objectContaining({ access: "public", addRandomSuffix: true }),
    );
    expect(del).not.toHaveBeenCalled();
  });

  it(`ne garde que les ${KEPT_VERSIONS} versions les plus récentes`, async () => {
    vi.stubEnv("BLOB_READ_WRITE_TOKEN", "test");
    const stamps = Array.from({ length: KEPT_VERSIONS + 2 }, (_, i) => (i + 1) * 1000);
    vi.mocked(list).mockResolvedValue(versions(...stamps) as never);
    await writeStoredContent(defaultContent);
    expect(del).toHaveBeenCalledWith(versions(2000, 1000).blobs.map((b) => b.url));
  });
});

describe("readStoredContent (écriture : lecture stricte)", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.mocked(get).mockReset();
    vi.restoreAllMocks();
  });

  it("refuse de repartir d'un content.json invalide (évite d'écraser le contenu par défaut)", async () => {
    vi.stubEnv("BLOB_READ_WRITE_TOKEN", "test");
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.mocked(get).mockResolvedValue({ statusCode: 200, stream: streamOf('{"version":1,"partners":"cassé"}') } as never);
    await expect(readStoredContent({ strict: true })).rejects.toThrow(/illisible|invalide/);
  });

  it("rattache les images du dépôt à leur version actuelle", async () => {
    vi.stubEnv("BLOB_READ_WRITE_TOKEN", "test");
    const stale = structuredClone(defaultContent);
    stale.partners[0].logo = { src: "/_next/static/media/ancienne-empreinte.png", width: 1, height: 1 };
    vi.mocked(get).mockResolvedValue({ statusCode: 200, stream: streamOf(JSON.stringify(stale)) } as never);
    const content = await readStoredContent();
    expect(content.partners[0].logo).toEqual(defaultContent.partners[0].logo);
  });
});
