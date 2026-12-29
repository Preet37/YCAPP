import { test } from "node:test";
import assert from "node:assert/strict";
import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { SAMPLE_SCHEDULE, isSampleTrack, toggleRoom } from "@/lib/demo-data";
import { BadgeCheck, CheckResult } from "./badge-check";
import { HowItWorksDemo } from "./how-it-works-demo";

/** What a visitor reads: the rendered markup with tags dropped and entities decoded. */
function textOf(element: ReactElement): string {
  return renderToStaticMarkup(element)
    .replace(/<[^>]+>/g, " ")
    .replace(/&#x27;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
}

function resultFor(track: readonly string[]) {
  return textOf(<CheckResult phase="done" kind="valid" trackEdited={!isSampleTrack(track)} />);
}

// Regression: after a passed check, clearing or editing the track on the floor left step 2
// still saying the sessions were "set as your track" while step 3 said "No rooms yet".
test("a passed check stops claiming the track once the track is edited", () => {
  assert.match(resultFor(SAMPLE_SCHEDULE), /set as your track/);

  const edits = {
    cleared: [],
    "one room removed": toggleRoom(SAMPLE_SCHEDULE, SAMPLE_SCHEDULE[0]),
    "one room added": toggleRoom(SAMPLE_SCHEDULE, "robotics-hardware-demos"),
  };
  for (const [name, track] of Object.entries(edits)) {
    assert.doesNotMatch(resultFor(track), /set as your track/, name);
    assert.match(resultFor(track), /you've changed your track since/, name);
  }
});

test("a new check never shows the last one's result", () => {
  for (const kind of ["valid", "shared"] as const) {
    const scanning = textOf(<CheckResult phase="scanning" kind={kind} trackEdited={false} />);
    assert.equal(scanning, "Reading the badge…");
  }
  const refused = textOf(<CheckResult phase="done" kind="shared" trackEdited={false} />);
  assert.match(refused, /different name/);
  assert.match(refused, /nothing was added to your track/);
  assert.doesNotMatch(refused, /passed|Recognised|set as your track/);
});

test("before any check runs, the demo says it is a sample and uploads nothing", () => {
  const text = textOf(<BadgeCheck onVerified={() => {}} trackEdited={false} />);
  assert.match(text, /not a real badge/);
  assert.match(text, /Nothing is uploaded here/);
  assert.doesNotMatch(text, /passed|Recognised/);
});

// Regression: earlier copy promised more than the product does. The real directory breaks
// ties by profile similarity (the demo uses names), and the check skips sessions it can't
// match, so "same ranking" and "maps each session" were both untrue.
test("the walkthrough claims only what the product does", () => {
  const text = textOf(<HowItWorksDemo signupHref={null} />);
  assert.doesNotMatch(text, /same ranking/i);
  assert.doesNotMatch(text, /maps (each|every|all)\b/i);
  assert.doesNotMatch(text, /\breal (schedule|attendees?|people)\b/i);
  assert.match(text, /most rooms in common come first/);
  assert.match(text, /sessions it can confidently match/);
  assert.match(text, /The attendees are fictional/);
});
