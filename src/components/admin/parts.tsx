"use client";

/* eslint-disable @next/next/no-img-element -- vignettes d'admin : pas besoin de l'optimisation d'images */

import { useEffect, useState, type ReactNode } from "react";
import type { Img } from "@/lib/content/schema";
import type { Status } from "./useAdminAction";
import styles from "./admin.module.css";

const TOAST_DURATION = 3500;

/**
 * Résultat d'une action : erreur dans le formulaire (à côté du problème),
 * réussite dans un toast en bas de l'écran qui disparaît tout seul.
 */
export function StatusLine({ status }: { status: Status }) {
  // Chaque action crée un nouvel objet Status : un nouveau succès relance le toast
  const [dismissed, setDismissed] = useState<Status>(null);

  useEffect(() => {
    if (status?.kind !== "success") return;
    const timer = setTimeout(() => setDismissed(status), TOAST_DURATION);
    return () => clearTimeout(timer);
  }, [status]);

  if (!status) return null;
  if (status.kind === "error") {
    return (
      <p role="alert" className={styles.error}>
        {status.text}
      </p>
    );
  }
  if (status === dismissed) return null;
  return (
    <div role="status" className={styles.toast}>
      <span className={styles.toastIcon} aria-hidden="true">
        ✓
      </span>
      {status.text}
      <button type="button" className={styles.toastClose} aria-label="Fermer" onClick={() => setDismissed(status)}>
        ✕
      </button>
    </div>
  );
}

type ItemRowProps = {
  /** Vignette ; à défaut, `placeholder` (ex. dessin de la catégorie). */
  image?: Img;
  placeholder?: ReactNode;
  alt: string;
  logo?: boolean;
  canUp: boolean;
  canDown: boolean;
  disabled: boolean;
  onMove: (direction: -1 | 1) => void;
  onDelete: () => void;
  /** Élément masqué sur le site : vignette atténuée. */
  dimmed?: boolean;
  /** Boutons supplémentaires, avant les flèches. */
  controls?: ReactNode;
  /** Bas de la cellule, aligné à droite (ex. « Enregistrer »). */
  footer?: ReactNode;
  children?: ReactNode;
};

/** Une ligne de liste : vignette, champs éventuels, flèches de tri et suppression. */
export function ItemRow({ image, placeholder, alt, logo, canUp, canDown, disabled, onMove, onDelete, dimmed, controls, footer, children }: ItemRowProps) {
  return (
    <li className={`${styles.item} ${dimmed ? styles.itemDimmed : ""}`}>
      {image ? (
        <img src={image.src} alt={alt} className={logo ? styles.thumbLogo : styles.thumb} loading="lazy" />
      ) : (
        <span className={`${styles.thumb} ${styles.thumbDrawing}`} role="img" aria-label={alt}>
          {placeholder}
        </span>
      )}
      <div className={styles.itemBody}>{children}</div>
      <div className={styles.itemControls}>
        {controls}
        <button type="button" className={styles.iconBtn} aria-label={`Monter : ${alt}`} disabled={disabled || !canUp} onClick={() => onMove(-1)}>
          ↑
        </button>
        <button type="button" className={styles.iconBtn} aria-label={`Descendre : ${alt}`} disabled={disabled || !canDown} onClick={() => onMove(1)}>
          ↓
        </button>
        <button type="button" className={`${styles.iconBtn} ${styles.danger}`} aria-label={`Supprimer : ${alt}`} disabled={disabled} onClick={onDelete}>
          ✕
        </button>
      </div>
      {footer && <div className={styles.itemFooter}>{footer}</div>}
    </li>
  );
}

/** Compare en ignorant les espaces au début et à la fin (le serveur les retire). */
const normalized = (value: unknown) => JSON.stringify(value, (_key, v) => (typeof v === "string" ? v.trim() : v));

/**
 * Brouillon d'un élément modifiable. `changed` indique s'il diffère des valeurs enregistrées ;
 * quand celles-ci changent (rafraîchissement après enregistrement), le brouillon les reprend.
 */
export function useDraft<T extends object>(saved: T) {
  const savedKey = normalized(saved);
  const [draft, setDraft] = useState(saved);
  const [base, setBase] = useState(savedKey);
  if (base !== savedKey) {
    setBase(savedKey);
    setDraft(saved);
  }
  const update = (patch: Partial<T>) => setDraft((d) => ({ ...d, ...patch }));
  return { draft, update, changed: normalized(draft) !== savedKey };
}

/** Sélecteur de photo (ouvre l'appareil photo ou la galerie sur téléphone) avec aperçu. */
export function PhotoField({
  file,
  onChange,
  logo,
  label = "Photo",
}: {
  file: File | null;
  onChange: (file: File | null) => void;
  logo?: boolean;
  label?: string;
}) {
  const preview = file ? URL.createObjectURL(file) : null;
  return (
    <div className={styles.field}>
      <span>{label}</span>
      <label className={styles.fileDrop}>
        {preview ? (
          <img src={preview} alt="Aperçu" className={logo ? styles.previewLogo : styles.preview} onLoad={() => URL.revokeObjectURL(preview)} />
        ) : (
          <span className={styles.muted}>Choisir une image…</span>
        )}
        <input
          type="file"
          accept={logo ? "image/png,image/webp" : "image/*"}
          className="sr-only"
          onChange={(e) => onChange(e.target.files?.[0] ?? null)}
        />
      </label>
      {logo && <small className={styles.muted}>Logo détouré (fond transparent), PNG ou WebP. Aperçu sur le fond jaune du bandeau.</small>}
    </div>
  );
}
