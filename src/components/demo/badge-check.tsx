"use client";

import { useEffect, useRef, useState } from "react";
import { usePrefersReducedMotion } from "./hooks";

type Kind = "valid" | "shared";
type Phase = "idle" | "scanning" | "done";

const SCAN_MS = 1300;

/**
 * The verification step, played back. Both outcomes follow the real rules in
 * src/app/api/onboarding/route.ts: a credential printed with someone else's name is
 * refused, and a valid one has its sessions mapped onto the program.
 *
 * The valid run maps the schedule straight away rather than when the animation ends.
 * That way nothing changes later, after the person has moved on, and a second run
 * simply lands on the same result.
 */
export function BadgeCheck({
  onVerified,
  trackEdited,
}: {
  onVerified: () => void;
  /** True once the track no longer holds what the sample schedule put there. */
  trackEdited: boolean;
}) {
  const reduced = usePrefersReducedMotion();
  const [phase, setPhase] = useState<Phase>("idle");
  const [kind, setKind] = useState<Kind>("valid");
  const [runId, setRunId] = useState(0);
  const timer = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
    };
  }, []);

  function run(which: Kind) {
    if (phase === "scanning") return;
    if (timer.current !== null) window.clearTimeout(timer.current);
    setKind(which);
    setRunId((n) => n + 1);
    setPhase("scanning");
    if (which === "valid") onVerified();
    timer.current = window.setTimeout(
      () => {
        timer.current = null;
        setPhase("done");
      },
      reduced ? 0 : SCAN_MS
    );
  }

  const scanning = phase === "scanning";
  const valid = kind === "valid";

  return (
    <div className="space-y-5">
      <div className="grid gap-5 sm:grid-cols-[minmax(0,15rem)_1fr] sm:items-start">
        <div className="relative overflow-hidden bg-surface border border-hairline p-5">
          {/* lanyard slot */}
          <span className="block mx-auto w-10 h-2 rounded-full bg-concrete-deep mb-4" />
          <p className="code text-slate">Startup School 2026</p>
          <p className="display text-xl mt-2 leading-tight">
            {valid ? "SAMPLE ATTENDEE" : "JORDAN LEE"}
          </p>
          <p className="code text-slate mt-1">
            {valid ? "Sample schedule · not a real badge" : "Printed name, someone else"}
          </p>
          <div className="mt-5 h-9 bg-graphite/90 bg-[repeating-linear-gradient(90deg,var(--concrete)_0_2px,transparent_2px_4px,var(--concrete)_4px_5px,transparent_5px_8px)] opacity-80" />
          {scanning && !reduced && (
            <span key={runId} className="scanline" aria-hidden="true" />
          )}
        </div>

        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => run("valid")}
              disabled={scanning}
              className="code bg-graphite text-concrete px-4 py-3 hover:bg-orange transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Check the sample schedule
            </button>
            <button
              type="button"
              onClick={() => run("shared")}
              disabled={scanning}
              className="code border border-graphite px-4 py-3 hover:bg-graphite hover:text-concrete transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Check a borrowed badge
            </button>
          </div>

          <div aria-live="polite" className="min-h-[9.5rem]">
            <CheckResult phase={phase} kind={kind} trackEdited={trackEdited} />
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * What the check has to say right now. It is worked out from the current run and the
 * current track every time, never stored, so it can't go on claiming a result that a later
 * run or an edit on the floor has undone.
 */
export function CheckResult({
  phase,
  kind,
  trackEdited,
}: {
  phase: Phase;
  kind: Kind;
  trackEdited: boolean;
}) {
  if (phase === "idle") {
    return (
      <p className="text-sm text-slate leading-relaxed">
        Nothing is uploaded here. Both buttons run the check on built-in samples, so you can see what
        it does.
      </p>
    );
  }
  if (phase === "scanning") {
    return <p className="code text-orange animate-pulse">Reading the badge…</p>;
  }
  if (kind === "shared") {
    return (
      <div className="text-sm border-l-2 border-orange bg-orange-wash px-4 py-3 leading-relaxed">
        <p>
          That credential is printed with a different name (JORDAN LEE). Please upload your own badge
          or schedule.
        </p>
        <p className="mt-2 text-slate">Refused, so nothing was added to your track.</p>
      </div>
    );
  }
  return (
    <ul className="space-y-2 text-sm">
      <Result delay={0}>Recognised as a Startup School 2026 schedule.</Result>
      <Result delay={120}>Name check passed: it is not printed for someone else.</Result>
      <Result delay={240}>
        {/* Kept to the same number of lines, so editing the floor below never moves the page. */}
        {trackEdited
          ? "Sessions mapped, but you've changed your track since."
          : "Sessions mapped to the official program and set as your track."}
      </Result>
    </ul>
  );
}

function Result({ delay, children }: { delay: number; children: React.ReactNode }) {
  return (
    <li className="animate-rise flex gap-2.5 leading-relaxed" style={{ animationDelay: `${delay}ms` }}>
      <span className="text-electric font-bold" aria-hidden="true">
        ✓
      </span>
      <span>{children}</span>
    </li>
  );
}
