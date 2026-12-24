import { describe, expect, it } from "vitest";
import { botReason, ELAPSED_FIELD, HONEYPOT_FIELD, MIN_FILL_TIME_MS } from "./anti-spam";

const form = (fields: Record<string, string>) => {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  return data;
};

describe("anti-spam des formulaires", () => {
  it("laisse passer un humain qui a pris son temps", () => {
    expect(botReason(form({ [ELAPSED_FIELD]: "20000" }))).toBeNull();
  });

  it("ne dépend plus de l'horloge de l'appareil (durée mesurée côté navigateur)", () => {
    // Avant : heure de l'appareil comparée à celle du serveur. Un téléphone en avance de 5 minutes
    // semblait avoir envoyé « dans le futur » et son message était jeté. La durée seule ne dépend d'aucune horloge.
    expect(botReason(form({ [ELAPSED_FIELD]: String(MIN_FILL_TIME_MS + 1) }))).toBeNull();
  });

  it("repère un envoi trop rapide", () => {
    expect(botReason(form({ [ELAPSED_FIELD]: "800" }))).toBe("envoi trop rapide");
  });

  it("repère le champ piège rempli", () => {
    expect(botReason(form({ [ELAPSED_FIELD]: "20000", [HONEYPOT_FIELD]: "http://spam" }))).toBe("champ piège rempli");
  });

  it("n'utilise plus le nom « website », que les navigateurs peuvent remplir tout seuls", () => {
    expect(HONEYPOT_FIELD).not.toMatch(/web|site|url|name|mail|phone|tel/i);
    expect(botReason(form({ [ELAPSED_FIELD]: "20000", website: "https://exemple.be" }))).toBeNull();
  });

  it("ne bloque pas un envoi sans durée (navigateur très ancien)", () => {
    expect(botReason(form({}))).toBeNull();
  });
});
