"use client";

import { useEffect, useState } from "react";
import { DEMO_PEOPLE, rankPeople } from "@/lib/demo-data";
import { usePrefersReducedMotion } from "./hooks";

const ROWS = 4;
const WIDTH = 30;
const CYCLE_MS = 2800;

/** Characters drop in one by one; only the ones that changed actually flip. */
export function FlapText({ text, className = "" }: { text: string; className?: string }) {
  return (
    <span className={`flap-board inline-block whitespace-pre ${className}`}>
      {Array.from(text).map((ch, i) => (
        <span
          key={`${i}-${ch}`}
          className="flap-cell"
          style={{ animationDelay: `${i * 18}ms` }}
        >
          {ch === " " ? "\u00a0" : ch}
        </span>
      ))}
    </span>
  );
}

function boardLabel(name: string) {
  const parts = name.split(/\s+/);
  const last = parts[parts.length - 1] ?? "";
  return `${parts[0].toUpperCase()} ${last.charAt(0).toUpperCase()}.`;
}

/**
 * The hero's departure board. It lists the people closest to the viewer's current track,
 * computed by the same ranking the directory uses, so it always agrees with the rest of
 * the page. It rotates through the list, flipping one row at a time.
 */
export function DepartureBoard({ mine }: { mine: readonly string[] }) {
  const reduced = usePrefersReducedMotion();
  const [offset, setOffset] = useState(0);

  useEffect(() => {
    if (reduced) return;
    const id = window.setInterval(() => setOffset((o) => o + 1), CYCLE_MS);
    return () => window.clearInterval(id);
  }, [reduced]);

  const ranked = rankPeople(DEMO_PEOPLE, mine);
  const rows = Array.from({ length: ROWS }, (_, i) => ranked[(offset + i) % ranked.length]);

  const lines = rows.map((person) => {
    const n = person.shared.length;
    const label = boardLabel(person.name).padEnd(14);
    const status = n > 0 ? `${n} IN COMMON` : "NO OVERLAP";
    return {
      key: person.id,
      text: `${label}${status}`.padEnd(WIDTH).slice(0, WIDTH),
      shared: n > 0,
    };
  });

  return (
    <div
      aria-hidden="true"
      className="bg-graphite text-concrete font-mono text-[0.8rem] sm:text-sm leading-none shadow-[0_24px_60px_-28px_rgba(19,20,24,0.55)] border border-graphite"
    >
      <div className="flex items-center justify-between border-b border-concrete/15 px-4 py-3">
        <span className="code text-concrete/70">Batch · Your track</span>
        <span className="code text-concrete/70 flex items-center gap-2">
          <span className="pulse-dot inline-block w-1.5 h-1.5 rounded-full bg-orange" />
          Demo
        </span>
      </div>
      <div className="px-4 py-4 space-y-3.5">
        {lines.map((line) => (
          <div key={line.key} className={line.shared ? "text-orange" : "text-concrete/80"}>
            <FlapText text={line.text} />
          </div>
        ))}
      </div>
      <div className="code text-concrete/45 border-t border-concrete/15 px-4 py-2.5">
        {mine.length > 0 ? "Closest matches first · fictional attendees" : "Tap your rooms to rank the board"}
      </div>
    </div>
  );
}
