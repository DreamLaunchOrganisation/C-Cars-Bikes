"use client";

import { useEffect, useState, type ReactNode } from "react";

/** Durée d'un cycle complet : construction, pause, puis déconstruction. */
const CYCLE_MS = 20_000;
/** Durée de la déconstruction : ≈ 2 s × --out (voir `.leaving` dans HeroLogo.module.css). */
const LEAVE_MS = 4_000;

type Props = {
  className: string;
  leavingClassName: string;
  children: ReactNode;
};

/**
 * Toutes les 20 s, le logo se déconstruit puis se reconstruit.
 * La reconstruction rejoue l'animation d'ouverture : on recrée simplement le
 * logo (nouvelle `key`), ses animations CSS repartent de zéro.
 * Rien ne bouge si l'utilisateur a demandé moins d'animations.
 */
export function LogoCycle({ className, leavingClassName, children }: Props) {
  const [cycle, setCycle] = useState(0);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    if (leaving) {
      const id = window.setTimeout(() => {
        setLeaving(false);
        setCycle((c) => c + 1);
      }, LEAVE_MS);
      return () => window.clearTimeout(id);
    }

    // Onglet en arrière-plan : on attend qu'il redevienne visible pour ne rien rater
    const onVisible = () => {
      if (!document.hidden) setLeaving(true);
    };
    const id = window.setTimeout(() => {
      if (document.hidden) document.addEventListener("visibilitychange", onVisible);
      else setLeaving(true);
    }, CYCLE_MS - LEAVE_MS);
    return () => {
      window.clearTimeout(id);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [cycle, leaving]);

  return (
    <div key={cycle} className={`${className} ${leaving ? leavingClassName : ""}`}>
      {children}
    </div>
  );
}
