import { describe, expect, it } from "vitest";
import { applySectionTexts, DEFAULT_TEXTS, InvalidTextError, normalizeText, resolveTexts, TEXT_FIELDS, textSections } from "./texts";

/** Toutes les valeurs actuelles d'une rubrique, pour simuler l'envoi du formulaire. */
const sectionValues = (id: string, overrides: Record<string, string> = {}) => {
  const section = textSections.find((s) => s.id === id)!;
  return { ...Object.fromEntries(section.fields.map((f) => [f.key, f.default])), ...overrides };
};

describe("textes modifiables", () => {
  it("a des clés uniques et des textes par défaut qui respectent leurs limites", () => {
    const fields = TEXT_FIELDS;
    expect(new Set(fields.map((f) => f.key)).size).toBe(fields.length);
    for (const f of fields) expect(f.default.length, f.key).toBeLessThanOrEqual(f.max);
  });

  it("utilise les textes par défaut quand rien n'a été enregistré (ancien contenu)", () => {
    expect(resolveTexts(undefined)).toEqual(DEFAULT_TEXTS);
  });

  it("utilise un texte enregistré, et le défaut s'il est vide, trop long ou inconnu", () => {
    const texts = resolveTexts({
      "services.title": "Mécanique de précision",
      "sales.title": "   ",
      "hero.ctaPrimary": "x".repeat(41),
      "inconnu.cle": "ignoré",
    });
    expect(texts["services.title"]).toBe("Mécanique de précision");
    expect(texts["sales.title"]).toBe(DEFAULT_TEXTS["sales.title"]);
    expect(texts["hero.ctaPrimary"]).toBe(DEFAULT_TEXTS["hero.ctaPrimary"]);
    expect(texts).not.toHaveProperty("inconnu.cle");
  });

  it("garde les retours à la ligne seulement là où ils sont permis", () => {
    expect(normalizeText(" Une question ?\r\nUn projet ? ", true)).toBe("Une question ?\nUn projet ?");
    expect(normalizeText("Prendre\nrendez-vous", false)).toBe("Prendre rendez-vous");
  });

  it("enregistre une rubrique en ne gardant que les textes modifiés", () => {
    const stored = applySectionTexts({ "hero.lead": "Ancien texte" }, "services", sectionValues("services", { "services.title": "  Nouveau titre " }));
    expect(stored).toEqual({ "hero.lead": "Ancien texte", "services.title": "Nouveau titre" });
  });

  it("retire un texte remis à l'original", () => {
    const stored = applySectionTexts({ "services.title": "Nouveau titre" }, "services", sectionValues("services"));
    expect(stored).toEqual({});
  });

  it("refuse un texte vide ou trop long, avec le nom du champ", () => {
    expect(() => applySectionTexts({}, "services", sectionValues("services", { "services.title": " " }))).toThrow(
      "« Grand titre » ne peut pas être vide.",
    );
    expect(() => applySectionTexts({}, "hero", sectionValues("hero", { "hero.ctaPrimary": "x".repeat(41) }))).toThrow(
      "« Bouton principal (vers le contact) » : 40 caractères maximum.",
    );
  });

  it("refuse une rubrique inconnue ou des champs manquants", () => {
    expect(() => applySectionTexts({}, "menu", {})).toThrow(InvalidTextError);
    expect(() => applySectionTexts({}, "hero", { "hero.lead": "Bonjour" })).toThrow(InvalidTextError);
  });
});
