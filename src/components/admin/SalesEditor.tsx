"use client";

import { useState, type FormEvent } from "react";
import { addSaleItem, moveSaleItem, removeSaleItem, setSaleImage, updateSaleItem } from "@/actions/admin";
import { Icon } from "@/components/ui/Icon";
import { saleCategories, saleCategoryTitle } from "@/data/sales";
import type { Img, SaleCategory, SaleItem } from "@/lib/content/schema";
import { ItemRow, PhotoField, StatusLine, useDraft } from "./parts";
import { uploadImage } from "./uploadImage";
import { useConfirm } from "./ConfirmDialog";
import { useAdminAction } from "./useAdminAction";
import styles from "./admin.module.css";

const MAX_DESCRIPTION = 500;

type AdminAction = ReturnType<typeof useAdminAction>;
type ImageChoice = "photo" | "default";

/** Dessin de la catégorie, affiché sur le site quand l'annonce n'a pas de photo. */
function CategoryDrawing({ category }: { category: SaleCategory }) {
  const icon = saleCategories.find((c) => c.slug === category)?.icon ?? "car";
  return <Icon name={icon} strokeWidth={2} aria-hidden="true" />;
}

/** Pictogramme « photo » (cadre, soleil, montagnes), dans le même trait que les dessins. */
function PhotoGlyph() {
  return (
    <svg viewBox="0 0 48 36" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="3" width="42" height="30" rx="4" />
      <circle cx="15" cy="13" r="4" />
      <path d="M3 28l12-10 9 8 7-6 14 11" />
    </svg>
  );
}

export function SalesEditor({ items }: { items: SaleItem[] }) {
  const action = useAdminAction();
  const { pending, status, setStatus, run } = action;
  const [category, setCategory] = useState<SaleCategory>("autos");
  const [description, setDescription] = useState("");
  const [choice, setChoice] = useState<ImageChoice>("photo");
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const busy = pending || uploading;

  async function onAdd(e: FormEvent) {
    e.preventDefault();
    if (choice === "photo" && !file) {
      return setStatus({ kind: "error", text: "Choisissez une photo, ou l'image par défaut de la catégorie." });
    }
    setUploading(true);
    try {
      let image: Img | undefined;
      if (choice === "photo" && file) {
        setStatus({ kind: "success", text: "Envoi de la photo…" });
        image = await uploadImage(file, "sales", "photo");
      }
      if (await run(() => addSaleItem({ category, description, image }), "Annonce publiée.")) {
        setDescription("");
        setFile(null);
      }
    } catch (error) {
      setStatus({ kind: "error", text: error instanceof Error ? error.message : "Envoi impossible." });
    } finally {
      setUploading(false);
    }
  }

  return (
    <section className={styles.panel} aria-labelledby="sales-title">
      <h2 id="sales-title" className={styles.panelTitle}>
        Vente ({items.length} annonces)
      </h2>

      <form onSubmit={onAdd} className={styles.addForm}>
        <h3>Nouvelle annonce</h3>
        <label className={styles.field}>
          <span>Catégorie</span>
          <select value={category} onChange={(e) => setCategory(e.target.value as SaleCategory)}>
            {saleCategories.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.title}
              </option>
            ))}
          </select>
        </label>
        <label className={styles.field}>
          <span>
            Description (prix compris si vous le souhaitez) — {description.length}/{MAX_DESCRIPTION}
          </span>
          <textarea value={description} onChange={(e) => setDescription(e.target.value)} required maxLength={MAX_DESCRIPTION} />
        </label>

        {/* Deux cartes à choisir ; les boutons radio restent dans la page (clavier, lecteurs d'écran) mais invisibles */}
        <fieldset className={styles.imageChoiceGroup}>
          <legend>Image de l&apos;annonce</legend>
          <div className={styles.imageChoices}>
            <label className={`${styles.imageChoice} ${choice === "photo" ? styles.imageChoiceOn : ""}`}>
              <input
                type="radio"
                name="sale-image"
                className="sr-only"
                checked={choice === "photo"}
                onChange={() => setChoice("photo")}
              />
              <span className={styles.choiceVisual}>
                <PhotoGlyph />
              </span>
              <span className={styles.choiceText}>
                <strong>Ma photo</strong>
                <small>Une photo de l&apos;article</small>
              </span>
            </label>
            <label className={`${styles.imageChoice} ${choice === "default" ? styles.imageChoiceOn : ""}`}>
              <input
                type="radio"
                name="sale-image"
                className="sr-only"
                checked={choice === "default"}
                onChange={() => setChoice("default")}
              />
              <span className={styles.choiceVisual}>
                <CategoryDrawing category={category} />
              </span>
              <span className={styles.choiceText}>
                <strong>Image par défaut</strong>
                <small>Dessin « {saleCategoryTitle(category)} »</small>
              </span>
            </label>
          </div>
        </fieldset>
        {choice === "photo" && <PhotoField file={file} onChange={setFile} />}

        <button type="submit" className="btn btn-primary" disabled={busy}>
          {uploading ? "Envoi…" : "Publier l'annonce"}
        </button>
      </form>

      <StatusLine status={status} />

      {items.length === 0 ? (
        <p className={styles.muted}>Aucune annonce : le site affiche les cases Autos, Motos, Pièces et Divers (lien vers le contact).</p>
      ) : (
        <ul className={styles.list}>
          {items.map((item, i) => (
            <SaleRow
              key={item.id}
              item={item}
              canUp={i > 0}
              canDown={i < items.length - 1}
              disabled={busy}
              setUploading={setUploading}
              action={action}
            />
          ))}
        </ul>
      )}
    </section>
  );
}

/** Une annonce : champs modifiables, choix de l'image, et « Enregistrer » en bas à droite de la cellule. */
function SaleRow({
  item,
  canUp,
  canDown,
  disabled,
  setUploading,
  action,
}: {
  item: SaleItem;
  canUp: boolean;
  canDown: boolean;
  disabled: boolean;
  setUploading: (uploading: boolean) => void;
  action: AdminAction;
}) {
  const { run, setStatus } = action;
  const confirm = useConfirm();
  // Après l'enregistrement, run() rafraîchit la page : les champs reprennent alors les valeurs enregistrées
  const { draft, update, changed } = useDraft({ category: item.category, description: item.description });

  async function onPhoto(file: File) {
    setUploading(true);
    try {
      setStatus({ kind: "success", text: "Envoi de la photo…" });
      const image = await uploadImage(file, "sales", "photo");
      await run(() => setSaleImage(item.id, image), item.image ? "Photo remplacée." : "Photo ajoutée.");
    } catch (error) {
      setStatus({ kind: "error", text: error instanceof Error ? error.message : "Envoi impossible." });
    } finally {
      setUploading(false);
    }
  }

  async function switchToDefault() {
    const ok = await confirm({
      title: "Utiliser l'image par défaut ?",
      message: `La photo sera supprimée et remplacée par le dessin de la catégorie « ${saleCategoryTitle(item.category)} ».`,
      confirmLabel: "Utiliser l'image par défaut",
    });
    if (ok) run(() => setSaleImage(item.id, null), "Image par défaut de la catégorie utilisée.");
  }

  return (
    <ItemRow
      image={item.image}
      // Sans photo : le dessin suit la catégorie en cours de modification
      placeholder={<CategoryDrawing category={draft.category} />}
      alt={`${saleCategoryTitle(item.category)} : ${item.description.slice(0, 40)}`}
      canUp={canUp}
      canDown={canDown}
      disabled={disabled}
      onMove={(dir) => run(() => moveSaleItem(item.id, dir), "Ordre mis à jour.")}
      onDelete={async () => {
        const ok = await confirm({
          title: "Supprimer cette annonce ?",
          message: item.image ? "Elle sera retirée du site avec sa photo." : "Elle sera retirée du site.",
        });
        if (ok) run(() => removeSaleItem(item.id), "Annonce supprimée.");
      }}
      footer={
        changed && (
          <button
            type="button"
            className="btn btn-primary"
            disabled={disabled}
            onClick={() => run(() => updateSaleItem(item.id, draft), "Modifications enregistrées.")}
          >
            Enregistrer
          </button>
        )
      }
    >
      <div className={styles.stackFields}>
        <select aria-label="Catégorie" value={draft.category} onChange={(e) => update({ category: e.target.value as SaleCategory })}>
          {saleCategories.map((c) => (
            <option key={c.slug} value={c.slug}>
              {c.title}
            </option>
          ))}
        </select>
        <textarea
          aria-label="Description"
          value={draft.description}
          onChange={(e) => update({ description: e.target.value })}
          maxLength={MAX_DESCRIPTION}
        />
        <div className={styles.imageActions}>
          <span className={styles.muted}>{item.image ? "Image : ma photo" : "Image : dessin par défaut de la catégorie"}</span>
          <label className={`btn btn-ghost ${styles.smallBtn} ${disabled ? styles.extraAddDisabled : ""}`}>
            {item.image ? "Changer la photo" : "Mettre ma photo"}
            <input
              type="file"
              accept="image/*"
              className="sr-only"
              disabled={disabled}
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (file) void onPhoto(file);
              }}
            />
          </label>
          {item.image && (
            <button type="button" className={`btn btn-ghost ${styles.smallBtn}`} disabled={disabled} onClick={switchToDefault}>
              Utiliser l&apos;image par défaut
            </button>
          )}
        </div>
      </div>
    </ItemRow>
  );
}
