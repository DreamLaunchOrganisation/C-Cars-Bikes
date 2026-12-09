"use client";

import { saveTexts } from "@/actions/admin";
import { normalizeText, resolveTexts, textSections, type TextSection, type Texts } from "@/lib/texts";
import { StatusLine, useDraft } from "./parts";
import { useAdminAction } from "./useAdminAction";
import styles from "./admin.module.css";

/**
 * Textes du site, une rubrique par section (dans l'ordre du site).
 * Chaque rubrique s'enregistre séparément ; « Rétablir » remet le texte d'origine.
 */
export function TextsEditor({ stored }: { stored: Record<string, string> | undefined }) {
  const texts = resolveTexts(stored);
  return (
    <section className={styles.panel} aria-labelledby="texts-title">
      <h2 id="texts-title" className={styles.panelTitle}>
        Textes du site
      </h2>
      <p className={styles.muted}>
        Ouvrez une rubrique pour modifier ses textes, puis cliquez sur « Enregistrer » en bas de la rubrique. Le site est
        mis à jour immédiatement.
      </p>
      {textSections.map((section) => (
        <TextSectionForm key={section.id} section={section} texts={texts} />
      ))}
    </section>
  );
}

function TextSectionForm({ section, texts }: { section: TextSection; texts: Texts }) {
  const { pending, status, run } = useAdminAction();
  const saved = Object.fromEntries(section.fields.map((f) => [f.key, texts[f.key as keyof Texts]]));
  // Après l'enregistrement, la page se rafraîchit : les champs reprennent les textes enregistrés
  const { draft, update, changed } = useDraft(saved);
  const modifiedCount = section.fields.filter((f) => saved[f.key] !== f.default).length;

  return (
    <details className={styles.textSection}>
      <summary>
        <span>{section.title}</span>
        {modifiedCount > 0 && (
          <small className={styles.textBadge}>
            {modifiedCount} texte{modifiedCount > 1 ? "s" : ""} modifié{modifiedCount > 1 ? "s" : ""}
          </small>
        )}
      </summary>

      <form
        className={styles.textFields}
        onSubmit={(e) => {
          e.preventDefault();
          run(() => saveTexts(section.id, draft), `Textes « ${section.title} » enregistrés.`);
        }}
      >
        {section.fields.map((field) => {
          const value = draft[field.key] ?? "";
          const length = normalizeText(value, field.multiline).length;
          const isOriginal = normalizeText(value, field.multiline) === field.default;
          const id = `text-${field.key}`;
          return (
            <div key={field.key} className={styles.field}>
              <div className={styles.textFieldHead}>
                <label htmlFor={id}>{field.label}</label>
                <small className={length > field.max ? styles.textCountOver : styles.muted}>
                  {length}/{field.max}
                </small>
              </div>
              {field.multiline ? (
                <textarea
                  id={id}
                  value={value}
                  onChange={(e) => update({ [field.key]: e.target.value })}
                  required
                  maxLength={field.max}
                  rows={field.max > 120 ? 4 : 2}
                />
              ) : (
                <input id={id} value={value} onChange={(e) => update({ [field.key]: e.target.value })} required maxLength={field.max} />
              )}
              {(field.hint || !isOriginal) && (
                <div className={styles.textFieldFoot}>
                  {field.hint && <small className={styles.muted}>{field.hint}</small>}
                  {!isOriginal && (
                    <button type="button" className={styles.linkBtn} onClick={() => update({ [field.key]: field.default })}>
                      Rétablir le texte d&apos;origine
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })}

        <StatusLine status={status} />
        {changed && (
          <div className={styles.textSave}>
            <button type="submit" className="btn btn-primary" disabled={pending}>
              {pending ? "Enregistrement…" : "Enregistrer"}
            </button>
          </div>
        )}
      </form>
    </details>
  );
}
