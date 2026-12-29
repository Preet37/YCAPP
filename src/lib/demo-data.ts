/**
 * Sample data and pure logic behind the /how-it-works walkthrough.
 *
 * Every attendee here is fictional. Room slugs are the canonical catalog slugs, so the
 * demo and the real directory agree on what "the same room" means. The functions mirror
 * the directory's room rule (only signal rooms count) and its ordering (most rooms in
 * common first). Search is literal in both places: the directory escapes % and _.
 */
import { EVENT_SESSIONS } from "./event-catalog";

export type DemoPerson = {
  id: string;
  name: string;
  building: string;
  lookingFor: string;
  rooms: string[];
};

/** Rooms that discriminate between attendees, in program order. Plenary sessions held everyone. */
export const DEMO_ROOMS = EVENT_SESSIONS.filter((s) => s.highSignal);

const ROOM_SLUGS = new Set(DEMO_ROOMS.map((r) => r.slug));

export function roomName(slug: string): string | null {
  return DEMO_ROOMS.find((r) => r.slug === slug)?.name ?? null;
}

/** The sample schedule the badge check reads. Also the starting state of the floor. */
export const SAMPLE_SCHEDULE: readonly string[] = [
  "d1-r1-garry-tan-east",
  "d1-r2-dmitri-dolgov-west",
  "d1-r3-susan-kare-west",
  "d2-r1-peter-steinberger-west",
];

/** True while a track holds exactly the sample schedule's rooms, in any order. */
export function isSampleTrack(rooms: readonly string[]): boolean {
  const held = new Set(rooms);
  return held.size === SAMPLE_SCHEDULE.length && SAMPLE_SCHEDULE.every((slug) => held.has(slug));
}

export const DEMO_PEOPLE: readonly DemoPerson[] = [
  {
    id: "mara",
    name: "Mara Okafor",
    building: "Edge inference for hospital imaging",
    lookingFor: "An infra engineer who has shipped GPU serving",
    rooms: ["d1-r1-garry-tan-east", "d1-r2-dmitri-dolgov-west", "d2-r2-chelsea-finn-west", "suite-session-yc-partner"],
  },
  {
    id: "tomas",
    name: "Tomás Reyes",
    building: "Solar micro-grids for rural clinics",
    lookingFor: "Someone who has sold into public hospitals",
    rooms: ["d1-r3-susan-kare-west", "research-poster-session", "d2-r2-max-hodak-east"],
  },
  {
    id: "hana",
    name: "Hana Lindqvist",
    building: "Compiler for GPU kernels written by agents",
    lookingFor: "A cofounder who can talk to hardware vendors",
    rooms: ["d1-r1-garry-tan-east", "robotics-hardware-demos", "d1-r2-blake-scholl-east"],
  },
  {
    id: "dev",
    name: "Dev Raman",
    building: "Voice agents for dental front desks",
    lookingFor: "Design partners with a phone-heavy workflow",
    rooms: ["d1-r1-jeff-dean-west", "d2-r1-max-junestrand-east", "d2-r2-max-hodak-east"],
  },
  {
    id: "lucia",
    name: "Lucia Ferraro",
    building: "Open tooling for red-teaming LLM apps",
    lookingFor: "Engineers who ship evals to production",
    rooms: [
      "d1-r1-garry-tan-east",
      "d1-r2-dmitri-dolgov-west",
      "d1-r3-susan-kare-west",
      "d2-r2-chelsea-finn-west",
    ],
  },
  {
    id: "kenji",
    name: "Kenji Mori",
    building: "Warehouse robots that learn from one demo",
    lookingFor: "A manufacturing operator to pilot with",
    rooms: [
      "d1-r1-garry-tan-east",
      "d2-r1-peter-steinberger-west",
      "robotics-hardware-demos",
      "d2-r2-chelsea-finn-west",
    ],
  },
];

/** Rooms both lists contain. Unknown or non-track slugs never count; order follows the program. */
export function sharedRooms(mine: readonly string[], theirs: readonly string[]): string[] {
  const mineSet = new Set(mine);
  const theirSet = new Set(theirs);
  return DEMO_ROOMS.filter((r) => mineSet.has(r.slug) && theirSet.has(r.slug)).map((r) => r.slug);
}

/** Adds the room if absent, removes it if present. Slugs outside the floor are ignored. */
export function toggleRoom(rooms: readonly string[], slug: string): string[] {
  if (!ROOM_SLUGS.has(slug)) return [...rooms];
  return rooms.includes(slug) ? rooms.filter((r) => r !== slug) : [...rooms, slug];
}

export function pluralRooms(n: number): string {
  return `${n} ${n === 1 ? "room" : "rooms"}`;
}

export function firstName(fullName: string): string {
  return fullName.trim().split(/\s+/)[0] ?? fullName;
}

/** The line under the comparison: the one sentence a person can act on right now. */
export function openerFor(shared: readonly string[], otherName: string): string {
  if (shared.length === 0) {
    return `No rooms in common with ${firstName(otherName)} yet. Tap your track to see where you might have stood next to each other.`;
  }
  const first = roomName(shared[0]);
  if (shared.length === 1) {
    return `You were both in ${first}. Ask ${firstName(otherName)} what they made of it.`;
  }
  return `You were both in ${pluralRooms(shared.length)}. Start with ${first}.`;
}

export type RankedPerson = DemoPerson & { shared: string[] };

/**
 * Same ordering rule as the directory API: when the viewer has rooms, people you shared
 * rooms with come first (most first). Ties are broken by name here; the API breaks them by
 * embedding closeness instead, so only the main rule is shared. With no rooms, the list
 * keeps its order.
 */
export function rankPeople(people: readonly DemoPerson[], mine: readonly string[]): RankedPerson[] {
  const ranked = people.map((p) => ({ ...p, shared: sharedRooms(mine, p.rooms) }));
  if (mine.length === 0) return ranked;
  return ranked.sort((a, b) => b.shared.length - a.shared.length || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
}

/**
 * Case-insensitive literal substring match over name, building and what they want.
 * Characters such as `%`, `_` and `(` are plain text, as they are in the directory.
 */
export function filterPeople<T extends DemoPerson>(people: readonly T[], query: string, room: string): T[] {
  const needle = query.trim().toLowerCase();
  return people.filter((p) => {
    if (room && !p.rooms.includes(room)) return false;
    if (!needle) return true;
    return [p.name, p.building, p.lookingFor].some((field) => field.toLowerCase().includes(needle));
  });
}

/**
 * The departure board's rows at one tick. The closest match is pinned to the top row, so
 * "closest first" is always true. The remaining slots rotate through everyone else.
 */
export function boardRows<T>(ranked: readonly T[], offset: number, rows: number): T[] {
  if (ranked.length === 0 || rows <= 0) return [];
  const rest = ranked.slice(1);
  const slots = Math.min(rows - 1, rest.length);
  const cycled = Array.from({ length: slots }, (_, i) => rest[(offset + i) % rest.length]);
  return [ranked[0], ...cycled];
}
