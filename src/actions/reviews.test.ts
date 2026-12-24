import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/reviews", () => ({ refreshReviews: vi.fn() }));
vi.mock("@/lib/reviews/store", () => ({
  TooManyReviewsError: class extends Error {},
  writeReview: vi.fn(async () => "reviews/001766000000000-AbC123.json"),
}));
vi.mock("@/lib/content/store", () => ({ StorageNotConfiguredError: class extends Error {} }));

import { refreshReviews } from "@/lib/reviews";
import { writeReview } from "@/lib/reviews/store";
import { initialReviewState } from "@/lib/reviews/schema";
import { submitReview } from "./reviews";
import { ELAPSED_FIELD, HONEYPOT_FIELD } from "@/lib/anti-spam";

const form = (fields: Record<string, string>) => {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  return data;
};
const valid = { name: "Julien D.", rating: "4", comment: "Accueil sympa et travail soigné.", [ELAPSED_FIELD]: "20000" };

beforeEach(() => vi.clearAllMocks());

describe("submitReview", () => {
  it("publie un avis valide et rafraîchit la liste", async () => {
    const state = await submitReview(initialReviewState, form(valid));
    expect(state.status).toBe("success");
    expect(writeReview).toHaveBeenCalledWith({ name: "Julien D.", rating: 4, comment: "Accueil sympa et travail soigné." });
    expect(refreshReviews).toHaveBeenCalled();
  });

  it("renvoie l'identifiant de l'avis publié (la page s'y place pour le montrer)", async () => {
    const state = await submitReview(initialReviewState, form(valid));
    expect(state.reviewId).toBe("reviews/001766000000000-AbC123.json");
  });

  it("ignore en silence un robot (champ piège ou envoi trop rapide)", async () => {
    expect((await submitReview(initialReviewState, form({ ...valid, [HONEYPOT_FIELD]: "x" }))).status).toBe("success");
    expect((await submitReview(initialReviewState, form({ ...valid, [ELAPSED_FIELD]: "500" }))).status).toBe("success");
    expect(writeReview).not.toHaveBeenCalled();
  });

  it("renvoie les erreurs par champ et les valeurs saisies", async () => {
    const state = await submitReview(initialReviewState, form({ ...valid, rating: "", comment: "A" }));
    expect(state.status).toBe("error");
    expect(Object.keys(state.errors ?? {}).sort()).toEqual(["comment", "rating"]);
    expect(state.values?.name).toBe("Julien D.");
    expect(writeReview).not.toHaveBeenCalled();
  });
});
