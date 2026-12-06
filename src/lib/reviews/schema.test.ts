import { describe, expect, it } from "vitest";
import { averageRating, reviewInputSchema } from "./schema";

const valid = { name: "Julien D.", rating: "5", comment: "Travail impeccable sur ma Ducati, merci !" };

describe("reviewInputSchema", () => {
  it("accepte un avis complet (la note arrive en texte depuis le formulaire)", () => {
    expect(reviewInputSchema.parse(valid)).toEqual({ ...valid, rating: 5 });
  });

  it("refuse une note absente ou hors de 1 à 5", () => {
    for (const rating of ["", "0", "6", "3.5"]) {
      expect(reviewInputSchema.safeParse({ ...valid, rating }).success).toBe(false);
    }
  });

  it("refuse un commentaire trop court", () => {
    expect(reviewInputSchema.safeParse({ ...valid, comment: "Top" }).success).toBe(false);
  });

  it("refuse les liens (spam)", () => {
    expect(reviewInputSchema.safeParse({ ...valid, comment: "Super garage, voir https://spam.example" }).success).toBe(false);
    expect(reviewInputSchema.safeParse({ ...valid, comment: "Achetez sur www.pas-cher.fr maintenant" }).success).toBe(false);
    expect(reviewInputSchema.safeParse({ ...valid, name: "promo.com" }).success).toBe(false);
  });
});

describe("averageRating", () => {
  it("arrondit au dixième, null sans avis", () => {
    expect(averageRating([])).toBeNull();
    expect(averageRating([{ rating: 5 }, { rating: 4 }, { rating: 4 }])).toBe(4.3);
  });
});
