import { ALL_CATALOG_SESSIONS } from "./event-catalog";

const SIGNAL_SLUGS = new Set(
  ALL_CATALOG_SESSIONS.filter((s) => s.highSignal).map((s) => s.slug)
);

/**
 * Rooms that say something about who stood next to whom. Center Court keynotes were
 * plenary, so everyone shared them and they must never count toward overlap, ranking or
 * the "N rooms in common" line. The directory API applies this to shared rooms.
 */
export function isSignalRoom(slug: string): boolean {
  return SIGNAL_SLUGS.has(slug);
}
