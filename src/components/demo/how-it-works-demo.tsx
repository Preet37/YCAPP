"use client";

import { useState } from "react";
import Link from "next/link";
import {
  DEMO_PEOPLE,
  DEMO_ROOMS,
  SAMPLE_SCHEDULE,
  isSampleTrack,
  pluralRooms,
  rankPeople,
  toggleRoom,
} from "@/lib/demo-data";
import { TrackStrip, shortLabel } from "@/components/overlap-track";
import { DepartureBoard } from "./departure-board";
import { BadgeCheck } from "./badge-check";
import { FloorBoard } from "./floor-board";
import { DirectoryPreview } from "./directory-preview";
import { useCountUp, useRevealOnce, usePrefersReducedMotion } from "./hooks";

/**
 * The whole walkthrough shares one piece of state: the viewer's track. The departure
 * board, the badge check, the floor, the step summaries and the directory all read it,
 * so a change made in one place shows up everywhere else straight away.
 */
export function HowItWorksDemo({ signupHref }: { signupHref: string | null }) {
  const [mine, setMine] = useState<string[]>([...SAMPLE_SCHEDULE]);
  const [compareId, setCompareId] = useState(DEMO_PEOPLE[0].id);

  const top = rankPeople(DEMO_PEOPLE, mine)[0];

  return (
    <>
      <Hero mine={mine} signupHref={signupHref} />
      <Ticker />
      <Stats />

      <section id="walkthrough" className="max-w-5xl mx-auto px-6 py-24">
        <SectionHead code="How it works" title="Four steps. One track." />

        <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_16rem] lg:gap-14">
        <Timeline>
          <Step n="01" title="Claim your seat">
            <p>
              Sign in with LinkedIn, answer two questions about what you&apos;re building, and
              optionally add a GitHub handle to fill in the rest. Nothing is published until you save.
            </p>
            <ul className="mt-5 space-y-2 text-sm max-w-md">
              <li className="flex items-center justify-between border border-hairline bg-surface px-4 py-2.5">
                <span>What you&apos;re building</span>
                <span className="code text-electric">required</span>
              </li>
              <li className="flex items-center justify-between border border-hairline bg-surface px-4 py-2.5">
                <span>Who you need to meet</span>
                <span className="code text-electric">required</span>
              </li>
              <li className="flex items-center justify-between border border-hairline bg-surface px-4 py-2.5">
                <span>LinkedIn</span>
                <span className="code text-electric">required</span>
              </li>
              <li className="flex items-center justify-between border border-dashed border-hairline bg-surface px-4 py-2.5 text-slate">
                <span>GitHub handle</span>
                <span className="code">optional</span>
              </li>
            </ul>
          </Step>

          <Step n="02" title="Show your proof">
            <p>
              Drop a badge or your YC Agent schedule. The check confirms it&apos;s a real Startup School
              credential, refuses one printed with someone else&apos;s name, and maps the sessions it can
              confidently match onto the official program.
            </p>
            <div className="mt-6">
              <BadgeCheck
                onVerified={() => setMine([...SAMPLE_SCHEDULE])}
                trackEdited={!isSampleTrack(mine)}
              />
            </div>
          </Step>

          <Step n="03" title="Your rooms become a track">
            <p>
              Each session becomes a room on your track. Afterparties you pick by hand count too.
            </p>
            <div className="mt-5 border border-hairline bg-surface p-4 min-h-[4.5rem]">
              {mine.length > 0 ? (
                <>
                  <p className="code text-slate mb-3">{pluralRooms(mine.length)} on your track</p>
                  <TrackStrip slugs={mine} tone="self" />
                </>
              ) : (
                <p className="text-sm text-slate">
                  No rooms yet. Run the check above, or tap rooms on the floor below.
                </p>
              )}
            </div>
          </Step>

          <Step n="04" title="Meet who was in the room">
            <p>
              The directory puts people you shared a room with first, with the overlap marked in
              orange. Open anyone to see their track and public code.
            </p>
            <div className="mt-5 border border-hairline bg-surface p-4">
              {top && top.shared.length > 0 ? (
                <p className="text-sm">
                  Top match right now:{" "}
                  <span className="font-semibold">{top.name}</span>
                  <span className="code text-orange ml-2">{pluralRooms(top.shared.length)} in common</span>
                </p>
              ) : (
                <p className="text-sm text-slate">No overlap yet. Tap rooms on the floor to find someone.</p>
              )}
            </div>
          </Step>
        </Timeline>
        <LiveRail mine={mine} />
        </div>
      </section>

      <div className="floor-rule max-w-5xl mx-auto" />

      <section id="floor" className="max-w-5xl mx-auto px-6 py-24">
        <SectionHead
          code="Interactive · your track"
          title={
            <>
              Tap the rooms you <span className="text-orange">were in.</span>
            </>
          }
          body="Blue is yours, dashed is theirs, orange is both. Pick someone to compare with. Every tap updates the count and the line beneath it."
        />
        <FloorBoard
          mine={mine}
          onToggle={(slug) => setMine((prev) => toggleRoom(prev, slug))}
          onClear={() => setMine([])}
          compareId={compareId}
          onCompare={setCompareId}
        />
      </section>

      <div className="floor-rule max-w-5xl mx-auto" />

      <section id="directory" className="max-w-5xl mx-auto px-6 py-24">
        <SectionHead
          code="Interactive · directory"
          title={
            <>
              Who you were <span className="text-orange">in the room with.</span>
            </>
          }
          body="Same rule as the real directory: the most rooms in common come first. Change your track above and this list re-sorts."
        />
        <DirectoryPreview mine={mine} />
      </section>

      <div className="floor-rule max-w-5xl mx-auto" />

      <section id="rules" className="max-w-5xl mx-auto px-6 py-24">
        <SectionHead code="What the check protects" title="The rules behind it." />
        <div className="grid gap-px bg-hairline border border-hairline sm:grid-cols-2">
          <Rule
            n="A"
            title="Private proof"
            body="Your screenshot is stored privately. Other attendees never see it."
          />
          <Rule
            n="B"
            title="Verified only"
            body="Only people whose credential passed the check appear in the directory or on a profile."
          />
          <Rule
            n="C"
            title="No borrowed badges"
            body="A credential printed with someone else's name is refused, and adds nothing to your track."
          />
          <Rule
            n="D"
            title="You publish"
            body="GitHub only fills blanks as suggestions. Nothing reaches your profile until you save it."
          />
        </div>
      </section>

      <CallToAction signupHref={signupHref} />

      <p className="max-w-5xl mx-auto px-6 pt-10 pb-14 text-xs text-slate leading-relaxed">
        Everything on this page is sample data. The attendees are fictional, and nothing you tap or
        scan is saved. Reloading starts the walkthrough over.
      </p>
    </>
  );
}

function Hero({ mine, signupHref }: { mine: readonly string[]; signupHref: string | null }) {
  return (
    <section className="arena-floor relative overflow-hidden border-b border-hairline">
      <div className="max-w-5xl mx-auto px-6 pt-14 pb-16 sm:pt-20">
        <p className="code text-slate animate-rise" style={{ animationDelay: "0ms" }}>
          Startup School 2026 · How Batch works
        </p>
        <h1
          className="display text-[clamp(2.6rem,7.4vw,6rem)] mt-5 animate-rise"
          style={{ animationDelay: "80ms" }}
        >
          Same arena. Same rooms.
          <br />
          <span className="text-orange">Find them.</span>
        </h1>

        <div className="mt-12 grid gap-12 lg:grid-cols-[1fr_minmax(0,26rem)] lg:items-end">
          <div>
            <p
              className="max-w-md text-lg text-slate leading-relaxed animate-rise"
              style={{ animationDelay: "160ms" }}
            >
              Batch turns the rooms you sat in into a track, then finds the people who sat in the same
              ones. This is the whole flow, running on sample data.
            </p>
            <div
              className="mt-9 flex flex-col sm:flex-row gap-3 animate-rise"
              style={{ animationDelay: "240ms" }}
            >
              <a
                href="#walkthrough"
                className="inline-flex items-center justify-center bg-graphite text-concrete font-semibold px-7 py-4 hover:bg-orange transition-colors"
              >
                Start the walkthrough ↓
              </a>
              {signupHref ? (
                <Link
                  href={signupHref}
                  prefetch={false}
                  className="inline-flex items-center justify-center border border-graphite px-7 py-4 font-semibold hover:bg-graphite hover:text-concrete transition-colors"
                >
                  Claim your seat
                </Link>
              ) : (
                <span className="inline-flex items-center border border-hairline bg-surface text-slate px-7 py-4 text-sm">
                  Sign-in is being configured.
                </span>
              )}
            </div>
          </div>

          <div className="animate-rise" style={{ animationDelay: "200ms" }}>
            <DepartureBoard mine={mine} />
          </div>
        </div>
      </div>
    </section>
  );
}

function Ticker() {
  const items = DEMO_ROOMS.map((r) => shortLabel(r.slug) ?? r.name);
  const loop = [...items, ...items];
  return (
    <div className="overflow-hidden bg-graphite text-concrete border-b border-graphite" aria-hidden="true">
      <div className="ticker-track py-3">
        {loop.map((label, i) => (
          <span key={i} className="code whitespace-nowrap px-5">
            {label} <span className="text-orange">✦</span>
          </span>
        ))}
      </div>
    </div>
  );
}

const STATS = [
  { to: 30000, label: "applied" },
  { to: 6000, label: "got in" },
  { to: DEMO_ROOMS.length, label: "rooms that count" },
  { to: 2, label: "days, one arena" },
] as const;

function Stats() {
  return (
    <section className="max-w-5xl mx-auto px-6 py-16">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-y-10 gap-x-6">
        {STATS.map((s) => (
          <Stat key={s.label} to={s.to} label={s.label} />
        ))}
      </div>
    </section>
  );
}

function Stat({ to, label }: { to: number; label: string }) {
  const reduced = usePrefersReducedMotion();
  const { ref, seen } = useRevealOnce<HTMLDivElement>(0.5);
  const value = useCountUp(seen ? to : 0, reduced ? 0 : 1400);
  return (
    <div ref={ref}>
      <p className="display text-4xl sm:text-5xl tabular-nums">{value.toLocaleString("en-US")}</p>
      <p className="code text-slate mt-2">{label}</p>
    </div>
  );
}

function SectionHead({
  code,
  title,
  body,
}: {
  code: string;
  title: React.ReactNode;
  body?: string;
}) {
  const { ref, seen } = useRevealOnce<HTMLDivElement>(0.3);
  return (
    <div ref={ref} className={`reveal ${seen ? "is-in" : ""} mb-14 max-w-2xl`}>
      <p className="code text-slate">{code}</p>
      <h2 className="display text-4xl sm:text-6xl mt-4">{title}</h2>
      {body && <p className="text-slate mt-5 leading-relaxed">{body}</p>}
    </div>
  );
}

/** Your track as it stands right now, pinned beside the steps so every change is visible. */
function LiveRail({ mine }: { mine: readonly string[] }) {
  const rooms = DEMO_ROOMS.filter((r) => mine.includes(r.slug));
  return (
    <aside className="mt-16 lg:mt-0 lg:sticky lg:top-24 self-start">
      <div className="bg-graphite text-concrete p-5">
        <p className="code text-concrete/60">Live · your track</p>
        <p className="display text-5xl mt-3 tabular-nums" aria-live="polite">
          {rooms.length}
        </p>
        <p className="code text-concrete/60 mt-1">{rooms.length === 1 ? "room mapped" : "rooms mapped"}</p>
        <ul className="mt-5 space-y-2 border-t border-concrete/15 pt-4">
          {rooms.map((r) => (
            <li key={r.slug} className="flex items-baseline gap-3 text-sm">
              <span className="code text-orange flex-shrink-0">{shortLabel(r.slug) ?? "•"}</span>
              <span className="text-concrete/80 leading-snug">{r.name.replace(/^Day \d (R\d )?— /, "")}</span>
            </li>
          ))}
          {rooms.length === 0 && (
            <li className="text-sm text-concrete/50">Nothing yet. Run the check or tap the floor.</li>
          )}
        </ul>
      </div>
    </aside>
  );
}

function Timeline({ children }: { children: React.ReactNode }) {
  const { ref, seen } = useRevealOnce<HTMLOListElement>(0.15);
  return (
    <ol ref={ref} className="relative space-y-20">
      <span
        aria-hidden="true"
        className={`timeline-line ${seen ? "is-in" : ""} absolute left-[1.1rem] sm:left-[1.4rem] top-3 bottom-3 w-[2px] bg-graphite/80`}
      />
      {children}
    </ol>
  );
}

function Step({ n, title, children }: { n: string; title: string; children: React.ReactNode }) {
  const { ref, seen } = useRevealOnce<HTMLLIElement>(0.25);
  return (
    <li ref={ref} className={`reveal ${seen ? "is-in" : ""} relative pl-14 sm:pl-[4.5rem]`}>
      <span
        aria-hidden="true"
        className={`absolute left-0 top-0 w-[2.25rem] h-[2.25rem] sm:w-[2.9rem] sm:h-[2.9rem] flex items-center justify-center code font-bold transition-colors duration-700 ${
          seen ? "bg-orange text-white" : "bg-concrete border-2 border-graphite text-graphite"
        }`}
      >
        {n}
      </span>
      <h3 className="display text-2xl sm:text-3xl">{title}</h3>
      <div className="mt-4 text-[1.02rem] text-graphite/90 leading-relaxed max-w-xl">{children}</div>
    </li>
  );
}

function Rule({ n, title, body }: { n: string; title: string; body: string }) {
  const { ref, seen } = useRevealOnce<HTMLDivElement>(0.3);
  return (
    <div ref={ref} className={`reveal ${seen ? "is-in" : ""} bg-concrete p-8 sm:p-10`}>
      <p className="code text-orange">{n}</p>
      <h3 className="display text-2xl mt-4">{title}</h3>
      <p className="text-slate mt-3 leading-relaxed">{body}</p>
    </div>
  );
}

function CallToAction({ signupHref }: { signupHref: string | null }) {
  const { ref, seen } = useRevealOnce<HTMLElement>(0.3);
  return (
    <section ref={ref} className={`reveal ${seen ? "is-in" : ""} bg-graphite text-concrete`}>
      <div className="max-w-5xl mx-auto px-6 py-24 grid gap-10 lg:grid-cols-[1fr_auto] lg:items-end">
        <div>
          <p className="code text-concrete/60">Your turn</p>
          <h2 className="display text-5xl sm:text-7xl mt-4">
            Your rooms are <span className="text-orange">waiting.</span>
          </h2>
          <p className="mt-6 max-w-md text-concrete/70 leading-relaxed">
            Verify your badge and the people you shared a room with show up here as they join.
          </p>
        </div>
        {signupHref ? (
          <Link
            href={signupHref}
            prefetch={false}
            className="inline-flex items-center justify-center bg-orange text-white font-semibold px-9 py-5 hover:bg-orange-deep transition-colors"
          >
            Claim your seat
          </Link>
        ) : (
          <span className="text-sm text-concrete/60">Sign-in is being configured.</span>
        )}
      </div>
    </section>
  );
}
