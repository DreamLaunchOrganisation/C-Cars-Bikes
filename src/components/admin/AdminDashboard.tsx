"use client";

import { useState } from "react";
import { logout } from "@/actions/admin-auth";
import type { SiteContent } from "@/lib/content/schema";
import type { Review } from "@/lib/reviews/schema";
import { ClientsEditor } from "./ClientsEditor";
import { ConfirmProvider } from "./ConfirmDialog";
import { ContactEditor } from "./ContactEditor";
import { PartnersEditor } from "./PartnersEditor";
import { ReviewsEditor } from "./ReviewsEditor";
import { SalesEditor } from "./SalesEditor";
import { TextsEditor } from "./TextsEditor";
import styles from "./admin.module.css";

const TABS = [
  { id: "partners", label: "Bandeau" },
  { id: "clients", label: "Nos clients" },
  { id: "sales", label: "Vente" },
  { id: "contact", label: "Coordonnées" },
  { id: "reviews", label: "Avis" },
  { id: "texts", label: "Textes" },
] as const;

type TabId = (typeof TABS)[number]["id"];

export function AdminDashboard({
  content,
  reviews,
  storageReady,
}: {
  content: SiteContent;
  reviews: Review[];
  storageReady: boolean;
}) {
  const [tab, setTab] = useState<TabId>("partners");

  return (
    <ConfirmProvider>
      <div className={styles.dashboard}>
        <header className={styles.topbar}>
          <h1 className={styles.loginTitle}>Administration</h1>
          <div className={styles.topActions}>
            <a href="/" target="_blank" rel="noopener" className="btn btn-ghost">
              Voir le site
            </a>
            <form action={logout}>
              <button type="submit" className="btn btn-ghost">
                Se déconnecter
              </button>
            </form>
          </div>
        </header>

        {!storageReady && (
          <p role="alert" className={styles.warning}>
            Le stockage n&apos;est pas configuré (BLOB_READ_WRITE_TOKEN manquant) : les modifications ne pourront pas être
            enregistrées.
          </p>
        )}

        <nav className={styles.tabs} role="tablist" aria-label="Rubriques">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              id={`tab-${t.id}`}
              aria-selected={tab === t.id}
              aria-controls={`panel-${t.id}`}
              className={`${styles.tab} ${tab === t.id ? styles.tabActive : ""}`}
              onClick={() => setTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </nav>

        <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
          {tab === "partners" && <PartnersEditor partners={content.partners} />}
          {tab === "clients" && <ClientsEditor photos={content.clients} />}
          {tab === "sales" && <SalesEditor items={content.sales} />}
          {tab === "contact" && (
            // Clé = valeurs enregistrées : après un enregistrement, le formulaire reprend celles du serveur
            <ContactEditor
              key={JSON.stringify([content.contact, content.openingHours])}
              contact={content.contact}
              hours={content.openingHours}
            />
          )}
          {tab === "reviews" && <ReviewsEditor reviews={reviews} />}
          {tab === "texts" && <TextsEditor stored={content.texts} />}
        </div>
      </div>
    </ConfirmProvider>
  );
}
