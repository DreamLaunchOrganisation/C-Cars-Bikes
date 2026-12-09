"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  addClientExtras,
  addClientPhoto,
  moveClientPhoto,
  removeClientExtra,
  removeClientPhoto,
  setClientMainPhoto,
  updateClientPhoto,
} from "@/actions/admin";
import { CLIENT_CATEGORIES, MAX_CLIENT_DESCRIPTION, MAX_CLIENT_EXTRAS, type ClientCategory, type ClientPhoto, type Img } from "@/lib/content/schema";
import { ItemRow, StatusLine, useDraft } from "./parts";
import { uploadImage } from "./uploadImage";
import { useConfirm } from "./ConfirmDialog";
import { useAdminAction } from "./useAdminAction";
import styles from "./admin.module.css";

/** Photo au premier plan + autres photos : nombre maximum de fichiers choisis à l'ajout. */
const MAX_NEW_PHOTOS = 1 + MAX_CLIENT_EXTRAS;

/** Recherche sans tenir compte des majuscules ni des accents. */
const normalize = (text: string) => text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

/** Envoie les photos une par une en affichant la progression. */
async function uploadPhotos(files: File[], setStatus: AdminAction["setStatus"]): Promise<Img[]> {
  const images: Img[] = [];
  for (const [i, file] of files.entries()) {
    setStatus({ kind: "success", text: files.length > 1 ? `Envoi de la photo ${i + 1} sur ${files.length}…` : "Envoi de la photo…" });
    images.push(await uploadImage(file, "clients", "photo"));
  }
  return images;
}

export function ClientsEditor({ photos }: { photos: ClientPhoto[] }) {
  const action = useAdminAction();
  const { pending, status, setStatus, run } = action;
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<ClientCategory>("Motos");
  const [description, setDescription] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [main, setMain] = useState(0);
  const [uploading, setUploading] = useState(false);
  const busy = pending || uploading;

  // Liste : un onglet par catégorie, comme sur le site, et une recherche par nom ou description
  const [tab, setTab] = useState<ClientCategory>("Motos");
  const [query, setQuery] = useState("");
  const searching = query.trim() !== "";
  const group = photos.filter((p) => p.category === tab);
  const shown = searching
    ? group.filter((p) => normalize(`${p.title} ${p.description ?? ""}`).includes(normalize(query.trim())))
    : group;

  async function onAdd(e: FormEvent) {
    e.preventDefault();
    if (files.length === 0) return setStatus({ kind: "error", text: "Choisissez au moins une photo." });
    setUploading(true);
    try {
      // La photo choisie pour le premier plan est envoyée d'abord, les autres suivent dans l'ordre choisi
      const ordered = [files[main], ...files.filter((_, i) => i !== main)];
      const [image, ...extras] = await uploadPhotos(ordered, setStatus);
      if (await run(() => addClientPhoto({ title, category, description, image, extras }), "Véhicule ajouté.")) {
        setTitle("");
        setDescription("");
        setFiles([]);
        setMain(0);
        // Affiche l'onglet du véhicule ajouté, sans filtre, pour le retrouver tout de suite
        setTab(category);
        setQuery("");
      }
    } catch (error) {
      setStatus({ kind: "error", text: error instanceof Error ? error.message : "Envoi impossible." });
    } finally {
      setUploading(false);
    }
  }

  return (
    <section className={styles.panel} aria-labelledby="clients-title">
      <h2 id="clients-title" className={styles.panelTitle}>
        Nos clients ({photos.length} véhicules)
      </h2>

      <form onSubmit={onAdd} className={styles.addForm}>
        <h3>Ajouter un véhicule</h3>
        <label className={styles.field}>
          <span>Titre (ex. Ferrari 348)</span>
          <input value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={80} />
        </label>
        <label className={styles.field}>
          <span>Catégorie</span>
          <select value={category} onChange={(e) => setCategory(e.target.value as ClientCategory)}>
            {CLIENT_CATEGORIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
        <DescriptionField value={description} onChange={setDescription} />
        <VehiclePhotosField
          files={files}
          main={main}
          disabled={busy}
          onChange={(nextFiles, nextMain) => {
            setFiles(nextFiles);
            setMain(nextMain);
          }}
          onTooMany={() =>
            setStatus({ kind: "error", text: `${MAX_NEW_PHOTOS} photos maximum par véhicule (1 au premier plan et ${MAX_CLIENT_EXTRAS} autres).` })
          }
        />
        <button type="submit" className="btn btn-primary" disabled={busy}>
          {uploading ? "Envoi…" : "Ajouter"}
        </button>
      </form>

      <StatusLine status={status} />

      <div className={styles.listTools}>
        <div className={styles.tabs} role="tablist" aria-label="Catégorie">
          {CLIENT_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              role="tab"
              aria-selected={cat === tab}
              className={`${styles.tab} ${cat === tab ? styles.tabActive : ""}`}
              onClick={() => setTab(cat)}
            >
              {cat} ({photos.filter((p) => p.category === cat).length})
            </button>
          ))}
        </div>
        <label className={styles.search}>
          <span className="sr-only">Rechercher un véhicule</span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Rechercher dans les ${tab.toLowerCase()} (nom, description)…`}
          />
        </label>
      </div>

      {group.length === 0 ? (
        <p className={styles.muted}>Aucun véhicule : l&apos;onglet {tab} est masqué sur le site.</p>
      ) : shown.length === 0 ? (
        <p className={styles.muted}>Aucun véhicule ne correspond à « {query.trim()} » dans les {tab.toLowerCase()}.</p>
      ) : (
        <>
          {searching && (
            <p className={styles.muted}>
              {shown.length} résultat{shown.length > 1 ? "s" : ""} sur {group.length}. Videz la recherche pour changer l&apos;ordre.
            </p>
          )}
          <ul className={styles.list}>
            {shown.map((photo, i) => (
              <ClientRow
                key={photo.id}
                photo={photo}
                // Pendant une recherche, les voisins affichés ne sont pas les vrais voisins : pas de tri
                canUp={!searching && i > 0}
                canDown={!searching && i < shown.length - 1}
                disabled={busy}
                setUploading={setUploading}
                action={action}
              />
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

/**
 * Photos d'un nouveau véhicule : plusieurs fichiers d'un coup (ou en plusieurs fois),
 * un clic sur une vignette la met au premier plan, ✕ la retire avant l'envoi.
 */
function VehiclePhotosField({
  files,
  main,
  disabled,
  onChange,
  onTooMany,
}: {
  files: File[];
  main: number;
  disabled: boolean;
  onChange: (files: File[], main: number) => void;
  onTooMany: () => void;
}) {
  const previews = useMemo(() => files.map((file) => URL.createObjectURL(file)), [files]);
  useEffect(() => () => previews.forEach((url) => URL.revokeObjectURL(url)), [previews]);

  function add(picked: File[]) {
    const next = [...files, ...picked];
    if (next.length > MAX_NEW_PHOTOS) onTooMany();
    onChange(next.slice(0, MAX_NEW_PHOTOS), main);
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
      <span>Photos du véhicule</span>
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
      {files.length < MAX_NEW_PHOTOS && (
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
      <small className={styles.muted}>
        Plusieurs photos possibles. Cliquez sur une vignette pour choisir celle qui sera au premier plan sur le site ; les autres
        s&apos;affichent en plein écran.
      </small>
    </div>
  );
}

/** Un véhicule : champs modifiables, autres photos, et « Enregistrer » en bas à droite de la cellule. */
function ClientRow({
  photo,
  canUp,
  canDown,
  disabled,
  setUploading,
  action,
}: {
  photo: ClientPhoto;
  canUp: boolean;
  canDown: boolean;
  disabled: boolean;
  setUploading: (uploading: boolean) => void;
  action: AdminAction;
}) {
  const { run, setStatus } = action;
  const confirm = useConfirm();
  // Après l'enregistrement, run() rafraîchit la page : les champs reprennent alors les valeurs enregistrées
  const { draft, update, changed } = useDraft({
    title: photo.title,
    category: photo.category,
    description: photo.description ?? "",
  });

  return (
    <ItemRow
      image={photo.image}
      alt={photo.title}
      canUp={canUp}
      canDown={canDown}
      disabled={disabled}
      onMove={(dir) => run(() => moveClientPhoto(photo.id, dir), "Ordre mis à jour.")}
      onDelete={async () => {
        const ok = await confirm({
          title: `Supprimer « ${photo.title} » ?`,
          message: "La photo principale et toutes les autres photos de ce véhicule seront supprimées du site.",
        });
        if (ok) run(() => removeClientPhoto(photo.id), "Photo supprimée.");
      }}
      footer={
        changed && (
          <button
            type="button"
            className="btn btn-primary"
            disabled={disabled}
            onClick={() => run(() => updateClientPhoto(photo.id, draft), "Modifications enregistrées.")}
          >
            Enregistrer
          </button>
        )
      }
    >
      <div className={styles.stackFields}>
        <div className={styles.inlineFields}>
          <input aria-label="Titre" value={draft.title} onChange={(e) => update({ title: e.target.value })} maxLength={80} />
          <select
            aria-label="Catégorie"
            value={draft.category}
            onChange={(e) => update({ category: e.target.value as ClientCategory })}
          >
            {CLIENT_CATEGORIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </div>
        <DescriptionField value={draft.description} onChange={(description) => update({ description })} />
      </div>
      <ClientExtras photo={photo} disabled={disabled} setUploading={setUploading} setStatus={setStatus} run={run} />
    </ItemRow>
  );
}

/** Description facultative, affichée à côté des photos en plein écran. */
function DescriptionField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    <label className={styles.field}>
      <span>Description (facultative)</span>
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        maxLength={MAX_CLIENT_DESCRIPTION}
        rows={4}
        placeholder={"Ex. Ducati Diavel 2012\n- 711 km\n- Rétros Rizoma"}
      />
      <small className={styles.muted}>Une ligne qui commence par « - » s&apos;affiche comme une puce.</small>
    </label>
  );
}

type AdminAction = ReturnType<typeof useAdminAction>;

/** Autres photos du véhicule (affichées en plein écran sur le site) : vignettes, ajout, suppression. */
function ClientExtras({
  photo,
  disabled,
  setUploading,
  setStatus,
  run,
}: {
  photo: ClientPhoto;
  disabled: boolean;
  setUploading: (uploading: boolean) => void;
  setStatus: AdminAction["setStatus"];
  run: AdminAction["run"];
}) {
  const confirm = useConfirm();
  const extras = photo.extras ?? [];
  const room = MAX_CLIENT_EXTRAS - extras.length;

  async function onFiles(files: File[]) {
    if (files.length === 0) return;
    if (files.length > room) {
      return setStatus({ kind: "error", text: `${MAX_CLIENT_EXTRAS} photos supplémentaires maximum (encore ${room} possibles).` });
    }
    setUploading(true);
    try {
      const images = await uploadPhotos(files, setStatus);
      await run(() => addClientExtras(photo.id, images), images.length > 1 ? "Photos ajoutées." : "Photo ajoutée.");
    } catch (error) {
      setStatus({ kind: "error", text: error instanceof Error ? error.message : "Envoi impossible." });
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className={styles.extras}>
      <span className={styles.muted}>Autres photos du véhicule ({extras.length}) · ★ pour la mettre au premier plan</span>
      <ul className={styles.extrasList}>
        {extras.map((img, i) => (
          <li key={img.src} className={styles.extra}>
            {/* eslint-disable-next-line @next/next/no-img-element -- vignette d'admin */}
            <img src={img.src} alt={`${photo.title}, photo ${i + 2}`} loading="lazy" />
            <button
              type="button"
              className={styles.extraMain}
              aria-label={`Mettre la photo ${i + 2} de ${photo.title} au premier plan`}
              title="Mettre au premier plan"
              disabled={disabled}
              onClick={() => run(() => setClientMainPhoto(photo.id, img.src), "Photo mise au premier plan.")}
            >
              ★
            </button>
            <button
              type="button"
              className={styles.extraRemove}
              aria-label={`Retirer la photo ${i + 2} de ${photo.title}`}
              disabled={disabled}
              onClick={async () => {
                const ok = await confirm({
                  title: "Retirer cette photo ?",
                  message: `Elle ne sera plus visible dans les photos de « ${photo.title} ».`,
                  confirmLabel: "Retirer",
                });
                if (ok) run(() => removeClientExtra(photo.id, img.src), "Photo retirée.");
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
              <span className="sr-only">Ajouter des photos à {photo.title}</span>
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
