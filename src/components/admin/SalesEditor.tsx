"use client";

import { useState, type FormEvent } from "react";
import { addSaleItem, moveSaleItem, removeSaleItem, updateSaleItem } from "@/actions/admin";
import { saleCategories, saleCategoryTitle } from "@/data/sales";
import type { SaleCategory, SaleItem } from "@/lib/content/schema";
import { ItemRow, PhotoField, StatusLine, useDraft } from "./parts";
import { uploadImage } from "./uploadImage";
import { useConfirm } from "./ConfirmDialog";
import { useAdminAction } from "./useAdminAction";
import styles from "./admin.module.css";

const MAX_DESCRIPTION = 500;

export function SalesEditor({ items }: { items: SaleItem[] }) {
  const { pending, status, setStatus, run } = useAdminAction();
  const confirm = useConfirm();
  const [category, setCategory] = useState<SaleCategory>("autos");
  const [description, setDescription] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const busy = pending || uploading;

  async function onAdd(e: FormEvent) {
    e.preventDefault();
    if (!file) return setStatus({ kind: "error", text: "Choisissez une photo." });
    setUploading(true);
    setStatus({ kind: "success", text: "Envoi de la photo…" });
    try {
      const image = await uploadImage(file, "sales", "photo");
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
        <PhotoField file={file} onChange={setFile} />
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
              run={run}
              confirm={confirm}
            />
          ))}
        </ul>
      )}
    </section>
  );
}

/** Une annonce : champs modifiables et « Enregistrer » en bas à droite de la cellule. */
function SaleRow({
  item,
  canUp,
  canDown,
  disabled,
  run,
  confirm,
}: {
  item: SaleItem;
  canUp: boolean;
  canDown: boolean;
  disabled: boolean;
  run: ReturnType<typeof useAdminAction>["run"];
  confirm: ReturnType<typeof useConfirm>;
}) {
  // Après l'enregistrement, run() rafraîchit la page : les champs reprennent alors les valeurs enregistrées
  const { draft, update, changed } = useDraft({ category: item.category, description: item.description });

  return (
    <ItemRow
      image={item.image}
      alt={`${saleCategoryTitle(item.category)} : ${item.description.slice(0, 40)}`}
      canUp={canUp}
      canDown={canDown}
      disabled={disabled}
      onMove={(dir) => run(() => moveSaleItem(item.id, dir), "Ordre mis à jour.")}
      onDelete={async () => {
        const ok = await confirm({
          title: "Supprimer cette annonce ?",
          message: "Elle sera retirée du site avec sa photo.",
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
      </div>
    </ItemRow>
  );
}
