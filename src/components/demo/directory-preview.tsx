"use client";

import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { DEMO_PEOPLE, DEMO_ROOMS, filterPeople, pluralRooms, rankPeople, roomName } from "@/lib/demo-data";
import { TrackStrip } from "@/components/overlap-track";
import { usePrefersReducedMotion } from "./hooks";

/**
 * A live copy of the directory. Ranking and the room filter follow the same rules as the
 * real page (src/app/api/directory/route.ts), and so does search (literal, not a pattern). Cards glide to their
 * new positions when the order changes, so a reshuffle reads as a move, not a jump.
 */
export function DirectoryPreview({ mine }: { mine: readonly string[] }) {
  const reduced = usePrefersReducedMotion();
  const [query, setQuery] = useState("");
  const [room, setRoom] = useState("");

  const people = useMemo(() => {
    const ranked = rankPeople(DEMO_PEOPLE, mine);
    const visible = filterPeople(ranked, query, room);
    return visible;
  }, [mine, query, room]);

  const listRef = useRef<HTMLUListElement>(null);
  const nodes = useRef(new Map<string, HTMLLIElement>());
  const previous = useRef(new Map<string, { top: number; left: number }>());

  // FLIP: remember where each card was, then animate from there to where it is now.
  useLayoutEffect(() => {
    const next = new Map<string, { top: number; left: number }>();
    nodes.current.forEach((el, id) => {
      const top = el.offsetTop;
      const left = el.offsetLeft;
      next.set(id, { top, left });
      const before = previous.current.get(id);
      if (before && !reduced && (before.top !== top || before.left !== left)) {
        el.animate(
          [
            { transform: `translate(${before.left - left}px, ${before.top - top}px)` },
            { transform: "translate(0, 0)" },
          ],
          { duration: 460, easing: "cubic-bezier(0.22, 1, 0.36, 1)" }
        );
      }
    });
    previous.current = next;
  });

  const sortedByOverlap = mine.length > 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row gap-2">
        <label className="sr-only" htmlFor="demo-search">
          Search what someone is building
        </label>
        <input
          id="demo-search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search what someone is building"
          className="flex-1 border border-hairline bg-surface px-4 py-3 text-sm focus:outline-none focus:border-orange transition-colors"
        />
        <label className="sr-only" htmlFor="demo-room">
          Filter by room
        </label>
        <select
          id="demo-room"
          value={room}
          onChange={(e) => setRoom(e.target.value)}
          className="border border-hairline bg-surface px-4 py-3 text-sm focus:outline-none focus:border-orange transition-colors sm:max-w-[16rem]"
        >
          <option value="">Every room</option>
          {DEMO_ROOMS.map((r) => (
            <option key={r.slug} value={r.slug}>
              {roomName(r.slug)}
            </option>
          ))}
        </select>
      </div>

      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <p className="code text-slate" aria-live="polite">
          {people.length} {people.length === 1 ? "person" : "people"}
          {" · "}
          {sortedByOverlap ? "closest in your rooms first" : "pick rooms on your track to rank them"}
        </p>
        {mine.length > 0 && <p className="code text-slate">Your rooms · {mine.length}</p>}
      </div>

      {people.length === 0 ? (
        <div className="border border-dashed border-hairline p-10 text-center">
          <p className="display text-2xl mb-2">Nobody matches that</p>
          <p className="text-sm text-slate max-w-sm mx-auto">
            Try a different room or clear the search.
          </p>
        </div>
      ) : (
        <ul ref={listRef} className="relative grid gap-3">
          {people.map((person) => {
            const n = person.shared.length;
            return (
              <li
                key={person.id}
                ref={(el) => {
                  if (el) nodes.current.set(person.id, el);
                  else nodes.current.delete(person.id);
                }}
                className="bg-surface border border-hairline p-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="font-semibold">{person.name}</h3>
                    {n > 0 ? (
                      <p className="code text-orange mt-1">
                        {pluralRooms(n)} in common
                      </p>
                    ) : (
                      <p className="code text-slate mt-1">No rooms in common</p>
                    )}
                  </div>
                  {n > 0 && (
                    <span className="code flex-shrink-0 text-orange" aria-hidden="true">
                      +{n}
                    </span>
                  )}
                </div>
                <p className="text-sm mt-3 leading-relaxed">{person.building}</p>
                <p className="text-sm text-slate mt-1 leading-relaxed">Wants to meet: {person.lookingFor}</p>
                <TrackStrip slugs={person.rooms} sharedSlugs={person.shared} className="mt-3.5" />
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
