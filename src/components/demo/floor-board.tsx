"use client";

import { DEMO_PEOPLE, DEMO_ROOMS, firstName, openerFor, pluralRooms, roomName, sharedRooms } from "@/lib/demo-data";
import { shortLabel } from "@/components/overlap-track";
import { useCountUp, usePrefersReducedMotion } from "./hooks";

/**
 * Two schedules laid over the same floor. Blue is yours, dashed is theirs, orange is both.
 * The tag on each tile says which, so the state is never carried by colour alone.
 */
export function FloorBoard({
  mine,
  onToggle,
  onClear,
  compareId,
  onCompare,
}: {
  mine: readonly string[];
  onToggle: (slug: string) => void;
  onClear: () => void;
  compareId: string;
  onCompare: (id: string) => void;
}) {
  const reduced = usePrefersReducedMotion();
  const other = DEMO_PEOPLE.find((p) => p.id === compareId) ?? DEMO_PEOPLE[0];
  const shared = sharedRooms(mine, other.rooms);
  const count = useCountUp(shared.length, reduced ? 0 : 380);

  const days = [1, 2] as const;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Compare with">
        <span className="code text-slate self-center mr-2">Compare with</span>
        {DEMO_PEOPLE.map((p) => {
          const active = p.id === other.id;
          return (
            <button
              key={p.id}
              type="button"
              aria-pressed={active}
              onClick={() => onCompare(p.id)}
              className={[
                "tile-press text-sm px-3.5 py-2 border transition-colors",
                active
                  ? "bg-graphite text-concrete border-graphite"
                  : "bg-surface border-hairline hover:border-slate",
              ].join(" ")}
            >
              {firstName(p.name)}
            </button>
          );
        })}
      </div>

      <div className="grid gap-8 lg:grid-cols-[1fr_17rem] lg:items-start">
        <div className="space-y-7">
          {days.map((day) => {
            const rooms = DEMO_ROOMS.filter((r) => r.day === day);
            return (
              <div key={day}>
                <p className="code text-slate mb-3">Day {day}</p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {rooms.map((room) => {
                    const yours = mine.includes(room.slug);
                    const theirs = other.rooms.includes(room.slug);
                    const both = yours && theirs;
                    const tag = both ? "Both" : yours ? "You" : theirs ? other.name.split(" ")[0] : "";
                    const label = shortLabel(room.slug) ?? room.type.replace("_", " ").toUpperCase();
                    return (
                      <button
                        key={room.slug}
                        type="button"
                        aria-pressed={yours}
                        onClick={() => onToggle(room.slug)}
                        title={room.name}
                        className={[
                          "tile-press group text-left border p-3 min-h-[5.75rem] flex flex-col justify-between transition-[background-color,border-color,color] duration-300",
                          both
                            ? "bg-orange border-orange text-white"
                            : yours
                              ? "bg-electric-wash border-electric/40 text-graphite"
                              : theirs
                                ? "bg-surface border-dashed border-slate/60 text-graphite"
                                : "bg-concrete-deep border-hairline text-slate hover:border-slate",
                        ].join(" ")}
                      >
                        <span className="flex items-center justify-between gap-2">
                          <span className={`code ${both ? "text-white/80" : "text-slate"}`}>{label}</span>
                          {tag && (
                            <span
                              className={[
                                "code px-1.5 py-0.5 leading-none",
                                both
                                  ? "bg-white text-orange font-bold"
                                  : yours
                                    ? "bg-electric text-white"
                                    : "bg-graphite text-concrete",
                              ].join(" ")}
                            >
                              {tag}
                            </span>
                          )}
                        </span>
                        <span className="text-[0.8rem] leading-snug mt-3 line-clamp-2">
                          {roomName(room.slug)?.replace(/^Day \d (R\d )?— /, "")}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-1 text-xs text-slate">
            <Legend swatch="bg-electric-wash border border-electric/40" label="Yours" />
            <Legend swatch="bg-surface border border-dashed border-slate/60" label={`${other.name.split(" ")[0]}'s`} />
            <Legend swatch="bg-orange" label="Both" />
            <button
              type="button"
              onClick={onClear}
              disabled={mine.length === 0}
              className="code ml-auto border border-hairline px-3 py-1.5 hover:border-graphite transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Clear my track
            </button>
          </div>
        </div>

        <aside className="lg:border-l lg:border-hairline lg:pl-8">
          <p className="code text-slate">In common with {firstName(other.name)}</p>
          <p className="display text-7xl text-orange mt-2 tabular-nums" aria-live="polite">
            {count}
          </p>
          <p className="code text-slate mt-2">{pluralRooms(shared.length).replace(/^\d+ /, "")}</p>
          <p className="text-[0.95rem] leading-relaxed mt-6 text-graphite min-h-[5.5rem]">
            {openerFor(shared, other.name)}
          </p>
        </aside>
      </div>
    </div>
  );
}

function Legend({ swatch, label }: { swatch: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-2">
      <span className={`inline-block w-3.5 h-3.5 ${swatch}`} aria-hidden="true" />
      {label}
    </span>
  );
}
