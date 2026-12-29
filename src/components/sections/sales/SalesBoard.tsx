"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type KeyboardEvent, type TouchEvent } from "react";
import { Icon } from "@/components/ui/Icon";
import { saleCategories, saleCategoryTitle } from "@/data/sales";
import { imageProps } from "@/lib/content/image-props";
import type { Img, SaleCategory, SaleItem } from "@/lib/content/schema";
import styles from "./Sales.module.css";

type Filter = "all" | SaleCategory;

/** Distance minimale (px) d'un glissement du doigt pour changer de photo. */
const SWIPE_MIN = 40;

/** Toutes les photos d'une annonce, la photo principale en premier. */
const photosOf = (item: SaleItem): Img[] => (item.image ? [item.image, ...(item.extras ?? [])] : []);

/** Annonces de vente : filtre par catégorie, grille de cartes, détail en grand. */
export function SalesBoard({ items }: { items: SaleItem[] }) {
  const [filter, setFilter] = useState<Filter>("all");
  const [opened, setOpened] = useState<SaleItem | null>(null);
  const [shot, setShot] = useState(0);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const touchX = useRef<number | null>(null);

  // Onglets : « Tout » + les catégories qui ont au moins une annonce
  const tabs: { value: Filter; label: string }[] = [
    { value: "all", label: "Tout" },
    ...saleCategories
      .filter((c) => items.some((item) => item.category === c.slug))
      .map((c) => ({ value: c.slug, label: c.title })),
  ];
  const visible = filter === "all" ? items : items.filter((item) => item.category === filter);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (opened && !dialog.open) dialog.showModal();
    if (!opened && dialog.open) dialog.close();
  }, [opened]);

  const open = (item: SaleItem) => {
    setShot(0);
    setOpened(item);
  };

  const shots = opened ? photosOf(opened) : [];
  const many = shots.length > 1;
  const showShot = (i: number) => setShot((i + shots.length) % shots.length);

  // Flèches du clavier et glissement du doigt dans la visionneuse
  const onKey = (e: KeyboardEvent) => {
    if (!many) return;
    if (e.key === "ArrowRight") showShot(shot + 1);
    if (e.key === "ArrowLeft") showShot(shot - 1);
  };
  const onTouchStart = (e: TouchEvent) => {
    touchX.current = e.touches[0]?.clientX ?? null;
  };
  const onTouchEnd = (e: TouchEvent) => {
    const start = touchX.current;
    touchX.current = null;
    const end = e.changedTouches[0]?.clientX;
    if (!many || start === null || end === undefined || Math.abs(end - start) < SWIPE_MIN) return;
    showShot(end < start ? shot + 1 : shot - 1);
  };

  return (
    <div>
      {tabs.length > 2 && (
        <div className={styles.tabs} role="tablist" aria-label="Catégorie">
          {tabs.map((tab) => (
            <button
              key={tab.value}
              type="button"
              role="tab"
              aria-selected={tab.value === filter}
              className={`${styles.tab} ${tab.value === filter ? styles.tabActive : ""}`}
              onClick={() => setFilter(tab.value)}
            >
              {tab.label}
            </button>
          ))}
        </div>
      )}

      {/* Sur téléphone : carrousel horizontal, comme « Nos clients » */}
      <ul className={`${styles.grid} ${styles.board}`}>
        {visible.map((item) => (
          <li key={item.id}>
            <button type="button" className={styles.card} onClick={() => open(item)}>
              {item.image ? (
                <span className={styles.visual}>
                  {item.extras && item.extras.length > 0 && (
                    <span className={styles.count} aria-label={`${item.extras.length + 1} photos`}>
                      {item.extras.length + 1} photos
                    </span>
                  )}
                  <Image
                    {...imageProps(item.image)}
                    alt=""
                    sizes="(max-width: 720px) 100vw, (max-width: 980px) 50vw, 25vw"
                    className={styles.photo}
                  />
                </span>
              ) : (
                <CategoryDrawing category={item.category} />
              )}
              <span className={styles.body}>
                <small className={styles.chip}>{saleCategoryTitle(item.category)}</small>
                <span className={styles.description}>{item.description}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      {visible.length > 1 && <p className={styles.hint}>Glissez pour voir plus →</p>}

      <dialog
        ref={dialogRef}
        className={styles.detail}
        onClose={() => setOpened(null)}
        onClick={(e) => e.target === e.currentTarget && setOpened(null)}
        onKeyDown={onKey}
        aria-label={opened ? `Annonce : ${saleCategoryTitle(opened.category)}` : undefined}
      >
        {opened && (
          <article className={styles.detailCard}>
            <button type="button" className={styles.close} aria-label="Fermer" onClick={() => setOpened(null)}>
              ✕
            </button>
            {shots.length > 0 ? (
              <div className={`${styles.viewer} ${many ? styles.viewerMany : ""}`} onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
                <Image
                  key={shots[shot].src}
                  {...imageProps(shots[shot])}
                  alt={many ? `Photo ${shot + 1} sur ${shots.length}` : ""}
                  sizes="(max-width: 900px) 100vw, 860px"
                  className={styles.detailPhoto}
                  onClick={many ? () => showShot(shot + 1) : undefined}
                />
                {many && (
                  <>
                    <button type="button" className={`${styles.arrow} ${styles.prev}`} aria-label="Photo précédente" onClick={() => showShot(shot - 1)}>
                      ←
                    </button>
                    <button type="button" className={`${styles.arrow} ${styles.next}`} aria-label="Photo suivante" onClick={() => showShot(shot + 1)}>
                      →
                    </button>
                    <span className={styles.counter} aria-live="polite">
                      {shot + 1} / {shots.length}
                    </span>
                  </>
                )}
              </div>
            ) : (
              <CategoryDrawing category={opened.category} detail />
            )}
            {many && (
              <ul className={styles.thumbs}>
                {shots.map((img, i) => (
                  <li key={img.src}>
                    <button
                      type="button"
                      className={`${styles.thumb} ${i === shot ? styles.thumbActive : ""}`}
                      aria-label={`Photo ${i + 1}`}
                      aria-current={i === shot}
                      onClick={() => showShot(i)}
                    >
                      <Image {...imageProps(img)} alt="" sizes="80px" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <div className={styles.detailBody}>
              <small className={styles.chip}>{saleCategoryTitle(opened.category)}</small>
              <p className={styles.fullDescription}>{opened.description}</p>
              <a href="#contact" className="btn btn-primary" onClick={() => setOpened(null)}>
                Nous contacter →
              </a>
            </div>
          </article>
        )}
      </dialog>
    </div>
  );
}

/** Annonce sans photo : le dessin de sa catégorie, comme sur les cases par défaut. */
function CategoryDrawing({ category, detail }: { category: SaleCategory; detail?: boolean }) {
  const icon = saleCategories.find((c) => c.slug === category)?.icon ?? "car";
  return (
    <span className={`${styles.categoryVisual} ${detail ? styles.detailDrawing : ""}`}>
      <Icon name={icon} strokeWidth={2} />
    </span>
  );
}
