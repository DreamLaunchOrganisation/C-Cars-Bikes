import { timeZone } from "@/data/site";
import type { DayHours, Slot } from "@/lib/content/schema";

/** "510" → "8h30", "780" → "13h" */
export function formatMinutes(min: number): string {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m ? `${h}h${String(m).padStart(2, "0")}` : `${h}h`;
}

/* --- Plages par défaut de l'admin ---------------------------------------- */

/** Matin par défaut : 8h30 – 12h. */
export const MORNING: Slot = { from: 510, to: 720 };
/** Après-midi par défaut : 13h – 18h. */
export const AFTERNOON: Slot = { from: 780, to: 1080 };
/** Journée type, proposée quand on décoche « Fermé ». */
export const DEFAULT_SLOTS: Slot[] = [MORNING, AFTERNOON];

/** Heures proposées dans l'admin : de 6h à 22h. */
const EARLIEST = 6 * 60;
const LATEST = 22 * 60;
/** Une plage qui commence avant 12h30 est celle du matin. */
const MIDDAY = 12 * 60 + 30;

/** Plages dans l'ordre de la journée. */
export function sortSlots(slots: Slot[]): Slot[] {
  return slots.toSorted((a, b) => a.from - b.from || a.to - b.to);
}

/**
 * Plage à rajouter à côté de celle qui reste : l'après-midi si c'est le matin qui reste,
 * le matin sinon. Valeurs par défaut, raccourcies si besoin pour ne pas chevaucher.
 */
export function missingSlot(existing: Slot): Slot {
  if (existing.from < MIDDAY) {
    const from = Math.min(Math.max(AFTERNOON.from, existing.to), LATEST - 60);
    return { from, to: Math.min(LATEST, Math.max(AFTERNOON.to, from + 60)) };
  }
  const to = Math.max(Math.min(MORNING.to, existing.from), EARLIEST + 60);
  return { from: Math.max(EARLIEST, Math.min(MORNING.from, to - 60)), to };
}

export function formatSlots(slots: Slot[]): string {
  if (slots.length === 0) return "Fermé";
  return slots.map((s) => `${formatMinutes(s.from)}–${formatMinutes(s.to)}`).join(" · ");
}

/** Jour de la semaine et minutes écoulées, à l'heure de l'atelier (Bruxelles). */
export function localTime(date: Date): { day: number; minutes: number } {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    weekday: "short",
    hour: "numeric",
    minute: "numeric",
    hourCycle: "h23",
  }).formatToParts(date);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  return {
    day: days.indexOf(get("weekday")),
    minutes: Number(get("hour")) * 60 + Number(get("minute")),
  };
}

export function isOpenAt(date: Date, hours: DayHours[]): boolean {
  const { day, minutes } = localTime(date);
  const today = hours.find((d) => d.day === day);
  return !!today?.slots.some((s) => minutes >= s.from && minutes < s.to);
}

/** Format "Mo-Fr 08:30-12:00" pour les données structurées schema.org. */
export function toSchemaTime(min: number): string {
  return `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;
}
