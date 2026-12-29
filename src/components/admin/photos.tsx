"use client";

import { useEffect, useMemo } from "react";
import type { ActionResult } from "@/actions/admin";
import type { Img } from "@/lib/content/schema";
import { uploadImage, type UploadFolder } from "./uploadImage";
import { useConfirm } from "./ConfirmDialog";
import type { useAdminAction } from "./useAdminAction";
import styles from "./admin.module.css";

/*
 * Plusieurs photos pour un même élément (véhicule de « Nos clients », annonce de « Vente ») :
 * une photo au premier plan et des photos supplémentaires.
 */

export type AdminAction = ReturnType<typeof useAdminAction>;

/** Envoie les photos une par une en affichant la progression. */
export async function uploadPhotos(files: File[], folder: UploadFolder, setStatus: AdminAction["setStatus"]): Promise<Img[]> {
  const images: Img[] = [];
  for (const [i, file] of files.entries()) {
    setStatus({ kind: "success", text: files.length > 1 ? `Envoi de la photo ${i + 1} sur ${files.length}…` : "Envoi de la photo…" });
    images.push(await uploadImage(file, folder, "photo"));
  }
  return images;
}

/** Place la photo choisie pour le premier plan en tête, les autres suivent dans l'ordre choisi. */
export function mainFirst(files: File[], main: number): File[] {
  return [files[main], ...files.filter((_, i) => i !== main)];
}

/**
 * Photos d'un nouvel élément : plusieurs fichiers d'un coup (ou en plusieurs fois),
 * un clic sur une vignette la met au premier plan, ✕ la retire avant l'envoi.
 */
export function NewPhotosField({
  label,
  hint,
  files,
  main,
  max,
  disabled,
  onChange,
  onTooMany,
}: {
  label: string;
  hint: string;
  files: File[];
  main: number;
  /** Nombre maximum de photos (premier plan compris). */
  max: number;
  disabled: boolean;
  onChange: (files: File[], main: number) => void;
  onTooMany: () => void;
}) {
  const previews = useMemo(() => files.map((file) => URL.createObjectURL(file)), [files]);
  useEffect(() => () => previews.forEach((url) => URL.revokeObjectURL(url)), [previews]);

  function add(picked: File[]) {
    const next = [...files, ...picked];
    if (next.length > max) onTooMany();
    onChange(next.slice(0, max), main);
  }

  function remove(index: number) {
    // La photo au premier plan retirée : la première restante prend sa place
    const nextMain = index === main ? 0 : index < main ? main - 1 : main;
    onChange(
      files.filter((_, i) => i !== index),
      nextMain,
    );
  }

  return (
    <div className={styles.field}>
      <span>{label}</span>
      {files.length > 0 && (
        <ul className={styles.newPhotos}>
          {files.map((file, i) => (
            <li key={previews[i]} className={`${styles.newPhoto} ${i === main ? styles.newPhotoMain : ""}`}>
              <button
                type="button"
                className={styles.newPhotoPick}
                aria-pressed={i === main}
                aria-label={i === main ? `${file.name} : au premier plan` : `Mettre ${file.name} au premier plan`}
                title={i === main ? "Photo au premier plan" : "Cliquer pour la mettre au premier plan"}
                disabled={disabled}
                onClick={() => onChange(files, i)}
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- aperçu local avant envoi */}
                <img src={previews[i]} alt="" />
                {i === main && <span className={styles.mainBadge}>★ Premier plan</span>}
              </button>
              <button
                type="button"
                className={styles.extraRemove}
                aria-label={`Retirer ${file.name}`}
                disabled={disabled}
                onClick={() => remove(i)}
              >
                ✕
              </button>
            </li>
          ))}
        </ul>
      )}
      {files.length < max && (
        <label className={`${styles.fileDrop} ${disabled ? styles.extraAddDisabled : ""}`}>
          <span className={styles.muted}>{files.length === 0 ? "Choisir les photos…" : "Ajouter d'autres photos…"}</span>
          <input
            type="file"
            accept="image/*"
            multiple
            className="sr-only"
            disabled={disabled}
            onChange={(e) => {
              const picked = Array.from(e.target.files ?? []);
              e.target.value = "";
              if (picked.length > 0) add(picked);
            }}
          />
        </label>
      )}
      <small className={styles.muted}>{hint}</small>
    </div>
  );
}

/** Photos supplémentaires d'un élément existant : vignettes, ★ premier plan, ✕ retrait, + ajout. */
export function ExtraPhotos({
  name,
  label,
  extras,
  max,
  folder,
  disabled,
  setUploading,
  action,
  onAdd,
  onMain,
  onRemove,
}: {
  /** Nom de l'élément, pour les textes d'accessibilité et la confirmation. */
  name: string;
  label: string;
  extras: Img[];
  max: number;
  folder: UploadFolder;
  disabled: boolean;
  setUploading: (uploading: boolean) => void;
  action: AdminAction;
  onAdd: (images: Img[]) => Promise<ActionResult>;
  onMain: (src: string) => Promise<ActionResult>;
  onRemove: (src: string) => Promise<ActionResult>;
}) {
  const { run, setStatus } = action;
  const confirm = useConfirm();
  const room = max - extras.length;

  async function onFiles(files: File[]) {
    if (files.length === 0) return;
    if (files.length > room) {
      return setStatus({ kind: "error", text: `${max} photos supplémentaires maximum (encore ${room} possibles).` });
    }
    setUploading(true);
    try {
      const images = await uploadPhotos(files, folder, setStatus);
      await run(() => onAdd(images), images.length > 1 ? "Photos ajoutées." : "Photo ajoutée.");
    } catch (error) {
      setStatus({ kind: "error", text: error instanceof Error ? error.message : "Envoi impossible." });
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className={styles.extras}>
      <span className={styles.muted}>
        {label} ({extras.length}) · ★ pour la mettre au premier plan
      </span>
      <ul className={styles.extrasList}>
        {extras.map((img, i) => (
          <li key={img.src} className={styles.extra}>
            {/* eslint-disable-next-line @next/next/no-img-element -- vignette d'admin */}
            <img src={img.src} alt={`${name}, photo ${i + 2}`} loading="lazy" />
            <button
              type="button"
              className={styles.extraMain}
              aria-label={`Mettre la photo ${i + 2} de ${name} au premier plan`}
              title="Mettre au premier plan"
              disabled={disabled}
              onClick={() => run(() => onMain(img.src), "Photo mise au premier plan.")}
            >
              ★
            </button>
            <button
              type="button"
              className={styles.extraRemove}
              aria-label={`Retirer la photo ${i + 2} de ${name}`}
              disabled={disabled}
              onClick={async () => {
                const ok = await confirm({
                  title: "Retirer cette photo ?",
                  message: `Elle ne sera plus visible dans les photos de « ${name} ».`,
                  confirmLabel: "Retirer",
                });
                if (ok) run(() => onRemove(img.src), "Photo retirée.");
              }}
            >
              ✕
            </button>
          </li>
        ))}
        {room > 0 && (
          <li>
            <label className={`${styles.extraAdd} ${disabled ? styles.extraAddDisabled : ""}`} title="Ajouter des photos">
              <span aria-hidden="true">+</span>
              <span className="sr-only">Ajouter des photos à {name}</span>
              <input
                type="file"
                accept="image/*"
                multiple
                className="sr-only"
                disabled={disabled}
                onChange={(e) => {
                  const files = Array.from(e.target.files ?? []);
                  e.target.value = "";
                  void onFiles(files);
                }}
              />
            </label>
          </li>
        )}
      </ul>
    </div>
  );
}
