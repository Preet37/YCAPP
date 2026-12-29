import { test } from "node:test";
import assert from "node:assert/strict";
import { isSignalRoom, sharedSignalSlugs } from "./rooms";
import { DEMO_PEOPLE, DEMO_ROOMS } from "./demo-data";


// The directory API counts only signal rooms toward "N rooms in common". Keynotes were
// plenary (everyone was there), so counting them made the ranking and the copy lie.
test("keynotes and Center Court sessions are never signal rooms", () => {
  assert.equal(isSignalRoom("d1-kickoff-garry-tan"), false);
  assert.equal(isSignalRoom("d1-cc-jensen-huang"), false);
  assert.equal(isSignalRoom("d2-cc-sam-altman"), false);
});

test("track rooms, suite sessions and after-parties are signal rooms", () => {
  assert.equal(isSignalRoom("d1-r1-garry-tan-east"), true);
  assert.equal(isSignalRoom("suite-session-yc-partner"), true);
  assert.equal(isSignalRoom("robotics-hardware-demos"), true);
  assert.equal(isSignalRoom("ap1-stripe"), true);
});

test("unknown, empty and near-miss slugs are not signal rooms", () => {
  assert.equal(isSignalRoom(""), false);
  assert.equal(isSignalRoom("nope"), false);
  assert.equal(isSignalRoom("D1-R1-GARRY-TAN-EAST"), false, "slugs are exact, not case-folded");
  assert.equal(isSignalRoom("d1-r1-garry-tan-east "), false, "trailing whitespace is not a match");
});

test("every room the demo floor draws is a signal room, so the demo and API agree", () => {
  for (const room of DEMO_ROOMS) assert.equal(isSignalRoom(room.slug), true, room.slug);
  // The sample attendees only ever hold signal rooms, so their shared counts match the API.
  for (const person of DEMO_PEOPLE) {
    for (const slug of person.rooms) assert.equal(isSignalRoom(slug), true, `${person.name}: ${slug}`);
  }
});

// Regression: the profile page counted keynotes the directory left out, so one person
// showed two different "rooms in common" numbers.
test("shared rooms leave out keynotes, unknown rooms and rooms only one person was in", () => {
  const mine = new Set(["d1-cc-jensen-huang", "d1-r1-garry-tan-east", "ap1-stripe", "nope"]);
  const theirs = ["ap1-stripe", "d1-cc-jensen-huang", "nope", "d1-r1-garry-tan-east", "d1-r3-susan-kare-west"];
  assert.deepEqual(
    sharedSignalSlugs(mine, theirs.map((slug) => ({ slug }))),
    ["ap1-stripe", "d1-r1-garry-tan-east"]
  );
  assert.deepEqual(sharedSignalSlugs(new Set(), [{ slug: "ap1-stripe" }]), []);
  assert.deepEqual(sharedSignalSlugs(mine, []), []);
});
