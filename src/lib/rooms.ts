import { ALL_CATALOG_SESSIONS } from "./event-catalog";

const SIGNAL_SLUGS = new Set(
  ALL_CATALOG_SESSIONS.filter((s) => s.highSignal).map((s) => s.slug)
);

/**
 * Rooms that say something about who stood next to whom. Center Court keynotes were
 * plenary, so everyone shared them and they must never count toward overlap, ranking or
 * the "N rooms in common" line.
 */
export function isSignalRoom(slug: string): boolean {
  return SIGNAL_SLUGS.has(slug);
}

/**
 * The rooms two people have in common, in the order `theirs` lists them. The directory and
 * the profile page both use this, so they always show the same number for the same person.
 */
export function sharedSignalSlugs(
  mine: ReadonlySet<string>,
  theirs: readonly { slug: string }[]
): string[] {
  return theirs.filter((r) => mine.has(r.slug) && isSignalRoom(r.slug)).map((r) => r.slug);
}
