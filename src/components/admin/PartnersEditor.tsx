"use client";

import { useState, type FormEvent } from "react";
import { addPartner, movePartner, removePartner, renamePartner, setPartnerHidden } from "@/actions/admin";
import type { Partner } from "@/lib/content/schema";
import { ItemRow, PhotoField, StatusLine } from "./parts";
import { uploadImage } from "./uploadImage";
import { useConfirm } from "./ConfirmDialog";
import { useAdminAction } from "./useAdminAction";
import styles from "./admin.module.css";

export function PartnersEditor({ partners }: { partners: Partner[] }) {
  const { pending, status, setStatus, run } = useAdminAction();
  const confirm = useConfirm();
  const [name, setName] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const busy = pending || uploading;
  const hiddenCount = partners.filter((p) => p.hidden).length;

  async function onAdd(e: FormEvent) {
    e.preventDefault();
    if (!file) return setStatus({ kind: "error", text: "Choisissez un logo." });
    setUploading(true);
    setStatus({ kind: "success", text: "Envoi du logo…" });
    try {
      const logo = await uploadImage(file, "partners", "logo");
      if (await run(() => addPartner({ name, logo }), "Logo ajouté au bandeau.")) {
        setName("");
        setFile(null);
      }
    } catch (error) {
      setStatus({ kind: "error", text: error instanceof Error ? error.message : "Envoi impossible." });
    } finally {
      setUploading(false);
    }
  }

  return (
    <section className={styles.panel} aria-labelledby="partners-title">
      <h2 id="partners-title" className={styles.panelTitle}>
        Bandeau jaune ({partners.length} logos
        {hiddenCount > 0 ? `, dont ${hiddenCount} masqué${hiddenCount > 1 ? "s" : ""}` : ""})
      </h2>

      <form onSubmit={onAdd} className={styles.addForm}>
        <h3>Ajouter un logo</h3>
        <label className={styles.field}>
          <span>Nom de la marque</span>
          <input value={name} onChange={(e) => setName(e.target.value)} required maxLength={60} />
        </label>
        <PhotoField file={file} onChange={setFile} logo label="Logo" />
        <button type="submit" className="btn btn-primary" disabled={busy}>
          {uploading ? "Envoi…" : "Ajouter"}
        </button>
      </form>

      <StatusLine status={status} />

      <ul className={styles.list}>
        {partners.map((p, i) => (
          <ItemRow
            key={p.id}
            image={p.logo}
            alt={p.name}
            logo
            canUp={i > 0}
            canDown={i < partners.length - 1}
            disabled={busy}
            dimmed={p.hidden}
            controls={
              <button
                type="button"
                className={`${styles.iconBtn} ${p.hidden ? styles.iconBtnOff : ""}`}
                aria-label={p.hidden ? `Afficher sur le site : ${p.name}` : `Masquer sur le site : ${p.name}`}
                aria-pressed={!!p.hidden}
                title={
                  p.hidden ? "Masqué sur le site : cliquer pour l'afficher" : "Visible sur le site : cliquer pour le masquer"
                }
                disabled={busy}
                onClick={() =>
                  run(
                    () => setPartnerHidden(p.id, !p.hidden),
                    p.hidden ? `« ${p.name} » est de nouveau visible sur le site.` : `« ${p.name} » est masqué sur le site.`,
                  )
                }
              >
                <EyeIcon off={!!p.hidden} />
              </button>
            }
            onMove={(dir) => run(() => movePartner(p.id, dir), "Ordre mis à jour.")}
            onDelete={async () => {
              const ok = await confirm({
                title: `Supprimer « ${p.name} » ?`,
                message: "Le logo sera supprimé définitivement. Pour le retirer du site sans le perdre, masquez-le plutôt.",
              });
              if (ok) run(() => removePartner(p.id), "Logo supprimé.");
            }}
          >
            <PartnerName
              // Clé = nom enregistré : après un enregistrement, le champ reprend la valeur du serveur
              key={p.name}
              name={p.name}
              disabled={busy}
              onSave={(newName) => run(() => renamePartner(p.id, newName), `Logo renommé en « ${newName.trim()} ».`)}
            />
            {p.hidden && <span className={styles.hiddenBadge}>Masqué sur le site</span>}
          </ItemRow>
        ))}
      </ul>
    </section>
  );
}

/** Nom du logo modifiable : « Enregistrer » apparaît dès qu'il change (Entrée valide aussi). */
function PartnerName({ name, disabled, onSave }: { name: string; disabled: boolean; onSave: (name: string) => void }) {
  const [value, setValue] = useState(name);
  const changed = value.trim() !== name && value.trim() !== "";

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (changed) onSave(value);
  }

  return (
    <form onSubmit={onSubmit} className={styles.inlineFields}>
      <input aria-label="Nom de la marque" value={value} onChange={(e) => setValue(e.target.value)} required maxLength={60} />
      {changed && (
        <button type="submit" className="btn btn-primary" disabled={disabled}>
          Enregistrer
        </button>
      )}
    </form>
  );
}

/** Œil ouvert (visible) ou barré (masqué). */
function EyeIcon({ off }: { off: boolean }) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
      <circle cx="12" cy="12" r="3" />
      {off && <path d="M3 3l18 18" />}
    </svg>
  );
}
