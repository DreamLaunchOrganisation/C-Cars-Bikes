"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import styles from "./admin.module.css";

type ConfirmOptions = {
  title: string;
  message?: string;
  /** Texte du bouton de validation (par défaut « Supprimer »). */
  confirmLabel?: string;
};

type Request = ConfirmOptions & { resolve: (ok: boolean) => void };

const ConfirmContext = createContext<((options: ConfirmOptions) => Promise<boolean>) | null>(null);

/**
 * Demande de confirmation dans une fenêtre de l'admin (remplace window.confirm).
 * `await confirm({ title })` renvoie true si l'utilisateur valide.
 */
export function useConfirm() {
  const confirm = useContext(ConfirmContext);
  if (!confirm) throw new Error("useConfirm doit être utilisé dans <ConfirmProvider>.");
  return confirm;
}

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [request, setRequest] = useState<Request | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  const confirm = useCallback(
    (options: ConfirmOptions) =>
      new Promise<boolean>((resolve) => {
        setRequest((previous) => {
          previous?.resolve(false);
          return { ...options, resolve };
        });
      }),
    [],
  );

  useEffect(() => {
    if (request && !dialogRef.current?.open) dialogRef.current?.showModal();
  }, [request]);

  /** Ferme la fenêtre et donne la réponse (Échap ou clic à côté = annuler). */
  const answer = (ok: boolean) => {
    request?.resolve(ok);
    setRequest(null);
    if (dialogRef.current?.open) dialogRef.current.close();
  };

  return (
    <ConfirmContext value={confirm}>
      {children}
      <dialog
        ref={dialogRef}
        className={styles.modal}
        aria-labelledby="confirm-title"
        aria-describedby={request?.message ? "confirm-message" : undefined}
        onClose={() => request && answer(false)}
        onClick={(e) => e.target === e.currentTarget && answer(false)}
      >
        {request && (
          <div className={styles.modalBody}>
            <h2 id="confirm-title" className={styles.modalTitle}>
              {request.title}
            </h2>
            {request.message && (
              <p id="confirm-message" className={styles.muted}>
                {request.message}
              </p>
            )}
            <div className={styles.modalActions}>
              {/* autoFocus sur Annuler : Entrée par réflexe ne supprime rien */}
              <button type="button" className="btn btn-ghost" autoFocus onClick={() => answer(false)}>
                Annuler
              </button>
              <button type="button" className={`btn ${styles.dangerBtn}`} onClick={() => answer(true)}>
                {request.confirmLabel ?? "Supprimer"}
              </button>
            </div>
          </div>
        )}
      </dialog>
    </ConfirmContext>
  );
}
