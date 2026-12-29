import { beforeEach, describe, expect, it, vi } from "vitest";
import { defaultContent } from "@/lib/content/defaults";
import type { SiteContent } from "@/lib/content/schema";

/* Session, stockage et Blob simulés : on teste les règles des actions. */
const state = vi.hoisted(() => ({ admin: true, content: null as unknown as SiteContent }));

vi.mock("@/lib/admin/session", async () => {
  class UnauthorizedError extends Error {
    constructor() {
      super("Session expirée, reconnectez-vous.");
    }
  }
  return {
    UnauthorizedError,
    requireAdmin: vi.fn(async () => {
      if (!state.admin) throw new UnauthorizedError();
    }),
  };
});
vi.mock("@/lib/content", () => ({
  mutateContent: vi.fn(async (change: (c: SiteContent) => SiteContent) => (state.content = change(state.content))),
}));
vi.mock("@vercel/blob", () => ({ del: vi.fn(async () => {}) }));
vi.mock("@/lib/reviews", () => ({ refreshReviews: vi.fn() }));
vi.mock("@/lib/reviews/store", async (importOriginal) => ({
  isReviewId: (await importOriginal<typeof import("@/lib/reviews/store")>()).isReviewId,
  deleteReview: vi.fn(async () => {}),
}));

import { del } from "@vercel/blob";
import { deleteReview } from "@/lib/reviews/store";
import {
  addClientExtras,
  addClientPhoto,
  addPartner,
  addSaleExtras,
  addSaleItem,
  moveClientPhoto,
  removeClientExtra,
  removeClientPhoto,
  removePartner,
  removeReview,
  removeSaleExtra,
  removeSaleItem,
  setClientMainPhoto,
  setSaleImage,
  setSaleMainPhoto,
  setPartnerHidden,
  saveContact,
  saveTexts,
  updateClientPhoto,
  updateSaleItem,
} from "./admin";

const blobImg = { src: "https://abc.public.blob.vercel-storage.com/uploads/partners/x.png", width: 200, height: 80 };

beforeEach(() => {
  state.admin = true;
  state.content = structuredClone(defaultContent);
  vi.mocked(del).mockClear();
});

describe("actions admin", () => {
  it("refuse toute modification sans session", async () => {
    state.admin = false;
    expect(await addPartner({ name: "Ohlins", logo: blobImg })).toEqual({
      ok: false,
      error: "Session expirée, reconnectez-vous.",
    });
    expect(state.content.partners).toHaveLength(36);
  });

  it("ajoute un logo à la fin du bandeau", async () => {
    expect(await addPartner({ name: "Ohlins", logo: blobImg })).toEqual({ ok: true });
    expect(state.content.partners.at(-1)).toMatchObject({ name: "Ohlins", logo: blobImg });
  });

  it("refuse une image qui ne vient pas du store Blob", async () => {
    const result = await addPartner({ name: "Pirate", logo: { ...blobImg, src: "https://evil.com/x.png" } });
    expect(result.ok).toBe(false);
    expect(state.content.partners).toHaveLength(36);
  });

  it("supprime l'image Blob d'un logo retiré", async () => {
    await addPartner({ name: "Ohlins", logo: blobImg });
    const id = state.content.partners.at(-1)!.id;
    expect(await removePartner(id)).toEqual({ ok: true });
    expect(state.content.partners).toHaveLength(36);
    expect(del).toHaveBeenCalledWith(blobImg.src);
  });

  it("masque puis réaffiche un logo sans le supprimer", async () => {
    expect(await setPartnerHidden("partner-0", true)).toEqual({ ok: true });
    expect(state.content.partners).toHaveLength(defaultContent.partners.length);
    expect(state.content.partners[0]).toMatchObject({ id: "partner-0", hidden: true });
    expect(await setPartnerHidden("partner-0", false)).toEqual({ ok: true });
    expect(state.content.partners[0].hidden).toBe(false);
    expect(del).not.toHaveBeenCalled();
  });

  it("refuse de masquer un logo qui n'existe pas", async () => {
    expect((await setPartnerHidden("inconnu", true)).ok).toBe(false);
  });

  it("ne supprime pas les images du dépôt", async () => {
    await removePartner("partner-0");
    expect(state.content.partners).toHaveLength(35);
    expect(del).not.toHaveBeenCalled();
  });

  it("déplace une photo client au sein de sa catégorie", async () => {
    const autos = () => state.content.clients.filter((c) => c.category === "Autos").map((c) => c.id);
    const [first, second] = autos();
    expect(await moveClientPhoto(second, -1)).toEqual({ ok: true });
    expect(autos().slice(0, 2)).toEqual([second, first]);
  });

  it("ajoute puis modifie une annonce", async () => {
    await addSaleItem({ category: "autos", description: "Alfa Romeo GTV 1974", image: blobImg });
    const id = state.content.sales[0].id;
    expect(await updateSaleItem(id, { category: "motos", description: "Ducati 900 SS" })).toEqual({ ok: true });
    expect(state.content.sales[0]).toMatchObject({ category: "motos", description: "Ducati 900 SS" });
  });

  describe("image d'une annonce", () => {
    const saleImg = { src: "https://abc.public.blob.vercel-storage.com/uploads/sales/a.jpg", width: 800, height: 600 };
    const otherImg = { ...saleImg, src: saleImg.src.replace("a.jpg", "b.jpg") };

    it("publie une annonce sans photo (image par défaut de la catégorie)", async () => {
      expect(await addSaleItem({ category: "pieces", description: "Carburateur Weber 40 DCOE" })).toEqual({ ok: true });
      expect(state.content.sales[0].image).toBeUndefined();
    });

    it("remplace la photo et supprime l'ancienne du stockage", async () => {
      await addSaleItem({ category: "autos", description: "Alfa Romeo GTV", image: saleImg });
      const id = state.content.sales[0].id;
      expect(await setSaleImage(id, otherImg)).toEqual({ ok: true });
      expect(state.content.sales[0].image).toEqual(otherImg);
      expect(del).toHaveBeenCalledWith(saleImg.src);
    });

    it("revient à l'image par défaut de la catégorie", async () => {
      await addSaleItem({ category: "autos", description: "Alfa Romeo GTV", image: saleImg });
      const id = state.content.sales[0].id;
      expect(await setSaleImage(id, null)).toEqual({ ok: true });
      expect(state.content.sales[0].image).toBeUndefined();
      expect(del).toHaveBeenCalledWith(saleImg.src);
    });

    it("refuse une photo qui ne vient pas du store Blob", async () => {
      await addSaleItem({ category: "autos", description: "Alfa Romeo GTV", image: saleImg });
      const id = state.content.sales[0].id;
      expect((await setSaleImage(id, { ...saleImg, src: "https://evil.com/x.jpg" })).ok).toBe(false);
      expect(state.content.sales[0].image).toEqual(saleImg);
    });
  });

  describe("photos supplémentaires d'une annonce", () => {
    const img = (name: string) => ({ src: `https://abc.public.blob.vercel-storage.com/uploads/sales/${name}.jpg`, width: 800, height: 600 });
    const [main, b, c] = [img("main"), img("b"), img("c")];
    const create = async () => {
      expect(await addSaleItem({ category: "autos", description: "Alfa Romeo GTV", image: main, extras: [b] })).toEqual({ ok: true });
      return state.content.sales[0].id;
    };

    it("publie une annonce avec plusieurs photos", async () => {
      await create();
      expect(state.content.sales[0]).toMatchObject({ image: main, extras: [b] });
    });

    it("refuse une photo supplémentaire étrangère au store Blob", async () => {
      const result = await addSaleItem({ category: "autos", description: "GTV", image: main, extras: [{ ...b, src: "https://evil.com/x.jpg" }] });
      expect(result.ok).toBe(false);
      expect(state.content.sales.some((s) => s.description === "GTV")).toBe(false);
    });

    it("ignore les photos supplémentaires d'une annonce sans photo", async () => {
      await addSaleItem({ category: "pieces", description: "Carburateur", extras: [b] });
      expect(state.content.sales[0].extras).toBeUndefined();
    });

    it("ajoute puis retire une photo supplémentaire", async () => {
      const id = await create();
      expect(await addSaleExtras(id, [c])).toEqual({ ok: true });
      expect(state.content.sales[0].extras).toEqual([b, c]);
      expect(await removeSaleExtra(id, b.src)).toEqual({ ok: true });
      expect(state.content.sales[0].extras).toEqual([c]);
      expect(del).toHaveBeenCalledWith(b.src);
    });

    it("refuse d'ajouter des photos à une annonce sans photo principale", async () => {
      await addSaleItem({ category: "pieces", description: "Carburateur" });
      const result = await addSaleExtras(state.content.sales[0].id, [c]);
      expect(result.ok).toBe(false);
    });

    it("met une autre photo au premier plan", async () => {
      const id = await create();
      expect(await setSaleMainPhoto(id, b.src)).toEqual({ ok: true });
      expect(state.content.sales[0]).toMatchObject({ image: b, extras: [main] });
      expect(del).not.toHaveBeenCalled();
    });

    it("le retour à l'image par défaut supprime aussi les photos supplémentaires", async () => {
      const id = await create();
      expect(await setSaleImage(id, null)).toEqual({ ok: true });
      expect(state.content.sales[0].image).toBeUndefined();
      expect(state.content.sales[0].extras).toBeUndefined();
      expect(del).toHaveBeenCalledWith(main.src);
      expect(del).toHaveBeenCalledWith(b.src);
    });

    it("changer la photo principale garde les autres", async () => {
      const id = await create();
      await setSaleImage(id, c);
      expect(state.content.sales[0]).toMatchObject({ image: c, extras: [b] });
    });

    it("supprimer l'annonce supprime toutes ses photos", async () => {
      const id = await create();
      expect(await removeSaleItem(id)).toEqual({ ok: true });
      expect(del).toHaveBeenCalledWith(main.src);
      expect(del).toHaveBeenCalledWith(b.src);
    });
  });

  it("refuse une description vide avec un message clair", async () => {
    expect(await addSaleItem({ category: "autos", description: "  ", image: blobImg })).toEqual({
      ok: false,
      error: "Ajoutez une description.",
    });
  });

  it("refuse des horaires qui se chevauchent", async () => {
    const hours = structuredClone(defaultContent.openingHours);
    hours[0].slots = [
      { from: 510, to: 720 },
      { from: 700, to: 800 },
    ];
    const result = await saveContact(defaultContent.contact, hours);
    expect(result).toEqual({ ok: false, error: "Les plages horaires se chevauchent." });
  });

  it("enregistre de nouvelles coordonnées", async () => {
    const contact = { phoneDisplay: "0471 11 22 33", email: "atelier@carbike.be" };
    expect(await saveContact(contact, defaultContent.openingHours)).toEqual({ ok: true });
    expect(state.content.contact).toEqual(contact);
  });

  describe("textes du site", () => {
    const heroValues = (overrides: Record<string, string> = {}) => ({
      "hero.lead": "Atelier de passionnés.",
      "hero.ctaPrimary": "Prendre rendez-vous →",
      "hero.ctaSecondary": "Nos services",
      ...overrides,
    });

    it("enregistre les textes modifiés d'une rubrique", async () => {
      expect(await saveTexts("hero", heroValues())).toEqual({ ok: true });
      expect(state.content.texts).toEqual({ "hero.lead": "Atelier de passionnés." });
    });

    it("refuse un texte vide avec le nom du champ, sans rien enregistrer", async () => {
      expect(await saveTexts("hero", heroValues({ "hero.ctaSecondary": "  " }))).toEqual({
        ok: false,
        error: "« Bouton secondaire (vers les services) » ne peut pas être vide.",
      });
      expect(state.content.texts).toBeUndefined();
    });

    it("refuse sans session", async () => {
      state.admin = false;
      expect((await saveTexts("hero", heroValues())).ok).toBe(false);
      expect(state.content.texts).toBeUndefined();
    });
  });

  it("enregistre ou efface la description d'un véhicule", async () => {
    const patch = { title: "Ferrari 348", category: "Autos" as const, description: "  Ferrari 348 TB\n- 30 000 km  " };
    expect(await updateClientPhoto("client-autos-3", patch)).toEqual({ ok: true });
    expect(state.content.clients.find((c) => c.id === "client-autos-3")!.description).toBe("Ferrari 348 TB\n- 30 000 km");
    expect(await updateClientPhoto("client-autos-3", { ...patch, description: "" })).toEqual({ ok: true });
    expect(state.content.clients.find((c) => c.id === "client-autos-3")!.description).toBe("");
  });

  describe("photos supplémentaires d'un véhicule", () => {
    const clientImg = { src: "https://abc.public.blob.vercel-storage.com/uploads/clients/y.jpg", width: 800, height: 600 };
    const target = () => state.content.clients.find((c) => c.id === "client-autos-2")!;
    const before = () => defaultContent.clients.find((c) => c.id === "client-autos-2")!.extras ?? [];

    it("ajoute des photos à la suite", async () => {
      expect(await addClientExtras("client-autos-2", [clientImg])).toEqual({ ok: true });
      expect(target().extras).toEqual([...before(), clientImg]);
    });

    it("refuse une photo qui ne vient pas du store Blob", async () => {
      const result = await addClientExtras("client-autos-2", [{ ...clientImg, src: "https://evil.com/y.jpg" }]);
      expect(result.ok).toBe(false);
      expect(target().extras).toEqual(before());
    });

    it("limite le nombre de photos supplémentaires", async () => {
      const many = Array.from({ length: 21 }, (_, i) => ({ ...clientImg, src: clientImg.src.replace("y.jpg", `${i}.jpg`) }));
      expect((await addClientExtras("client-autos-2", many)).ok).toBe(false);
    });

    it("retire une photo et supprime son fichier", async () => {
      await addClientExtras("client-autos-2", [clientImg]);
      expect(await removeClientExtra("client-autos-2", clientImg.src)).toEqual({ ok: true });
      expect(target().extras).toEqual(before());
      expect(del).toHaveBeenCalledWith(clientImg.src);
    });

    it("crée un véhicule avec ses autres photos dès l'ajout", async () => {
      const main = { ...clientImg, src: clientImg.src.replace("y.jpg", "main.jpg") };
      expect(await addClientPhoto({ title: "Ducati Diavel", category: "Motos", image: main, extras: [clientImg] })).toEqual({ ok: true });
      const added = state.content.clients.at(-1)!;
      expect(added.image).toEqual(main);
      expect(added.extras).toEqual([clientImg]);
    });

    it("refuse à l'ajout une autre photo qui ne vient pas du store Blob", async () => {
      const result = await addClientPhoto({
        title: "Ducati Diavel",
        category: "Motos",
        image: clientImg,
        extras: [{ ...clientImg, src: "https://evil.com/z.jpg" }],
      });
      expect(result.ok).toBe(false);
      expect(state.content.clients).toHaveLength(defaultContent.clients.length);
    });

    it("met une autre photo au premier plan (l'ancienne prend sa place)", async () => {
      await addClientExtras("client-autos-2", [clientImg]);
      const oldMain = target().image;
      expect(await setClientMainPhoto("client-autos-2", clientImg.src)).toEqual({ ok: true });
      expect(target().image).toEqual(clientImg);
      expect(target().extras).toEqual([...before(), oldMain]);
    });

    it("refuse de mettre au premier plan une photo qui n'est pas celle du véhicule", async () => {
      const result = await setClientMainPhoto("client-autos-2", "https://abc.public.blob.vercel-storage.com/autre.jpg");
      expect(result.ok).toBe(false);
      expect(target().image).toEqual(defaultContent.clients.find((c) => c.id === "client-autos-2")!.image);
    });

    it("supprime aussi les photos supplémentaires quand on retire le véhicule", async () => {
      await addClientExtras("client-autos-2", [clientImg]);
      await removeClientPhoto("client-autos-2");
      expect(del).toHaveBeenCalledWith(clientImg.src);
    });
  });

  it("supprime un avis", async () => {
    const id = "reviews/001765000000000-AbC123.json";
    expect(await removeReview(id)).toEqual({ ok: true });
    expect(deleteReview).toHaveBeenCalledWith(id);
  });

  it("refuse de supprimer autre chose qu'un avis", async () => {
    expect((await removeReview("content/000001765000000000.json")).ok).toBe(false);
    expect((await removeReview("reviews/../content.json")).ok).toBe(false);
  });
});
