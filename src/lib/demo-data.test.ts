import { test } from "node:test";
import assert from "node:assert/strict";
import {
  DEMO_PEOPLE,
  DEMO_ROOMS,
  SAMPLE_SCHEDULE,
  boardRows,
  filterPeople,
  isSampleTrack,
  openerFor,
  pluralRooms,
  rankPeople,
  sharedRooms,
  toggleRoom,
} from "./demo-data";
import { ALL_CATALOG_SESSIONS } from "./event-catalog";

const GARRY = "d1-r1-garry-tan-east";
const DOLGOV = "d1-r2-dmitri-dolgov-west";
const KARE = "d1-r3-susan-kare-west";

test("sample data only uses real catalog slugs, so the demo and the directory agree", () => {
  const known = new Set(ALL_CATALOG_SESSIONS.map((s) => s.slug));
  for (const slug of SAMPLE_SCHEDULE) assert.ok(known.has(slug), `unknown sample slug ${slug}`);
  for (const person of DEMO_PEOPLE) {
    for (const slug of person.rooms) assert.ok(known.has(slug), `${person.name} has unknown slug ${slug}`);
  }
  const ids = DEMO_PEOPLE.map((p) => p.id);
  assert.equal(new Set(ids).size, ids.length, "person ids must be unique");
});

test("sharedRooms returns the overlap in program order, not argument order", () => {
  assert.deepEqual(sharedRooms([KARE, GARRY], [GARRY, KARE]), [GARRY, KARE]);
});

test("sharedRooms ignores unknown slugs and duplicates", () => {
  assert.deepEqual(sharedRooms(["nope", GARRY, GARRY], [GARRY, "nope"]), [GARRY]);
});

test("sharedRooms never counts plenary sessions, since everyone was in them", () => {
  assert.deepEqual(sharedRooms(["d1-cc-jensen-huang"], ["d1-cc-jensen-huang"]), []);
});

test("sharedRooms with an empty side is empty", () => {
  assert.deepEqual(sharedRooms([], SAMPLE_SCHEDULE), []);
  assert.deepEqual(sharedRooms(SAMPLE_SCHEDULE, []), []);
});

test("toggleRoom adds, removes, and round-trips back to the start", () => {
  const once = toggleRoom(SAMPLE_SCHEDULE, GARRY);
  assert.ok(!once.includes(GARRY));
  const twice = toggleRoom(once, GARRY);
  assert.deepEqual([...twice].sort(), [...SAMPLE_SCHEDULE].sort());
});

test("toggleRoom ignores a slug that is not on the floor", () => {
  assert.deepEqual(toggleRoom(SAMPLE_SCHEDULE, "d1-cc-jensen-huang"), [...SAMPLE_SCHEDULE]);
  assert.deepEqual(toggleRoom(SAMPLE_SCHEDULE, ""), [...SAMPLE_SCHEDULE]);
});

test("openerFor covers none, one and several shared rooms, and pluralises correctly", () => {
  assert.match(openerFor([], "Mara Okafor"), /^No rooms in common with Mara yet/);
  assert.equal(
    openerFor([DOLGOV], "Mara Okafor"),
    "You were both in Day 1 R2 — Dmitri Dolgov (West). Ask Mara what they made of it."
  );
  assert.equal(
    openerFor([GARRY, DOLGOV], "Mara Okafor"),
    "You were both in 2 rooms. Start with Day 1 R1 — Garry Tan (East)."
  );
  assert.equal(pluralRooms(0), "0 rooms");
  assert.equal(pluralRooms(1), "1 room");
  assert.equal(pluralRooms(3), "3 rooms");
});

test("rankPeople puts the most shared rooms first and breaks ties by name", () => {
  const ranked = rankPeople(DEMO_PEOPLE, SAMPLE_SCHEDULE);
  const counts = ranked.map((p) => p.shared.length);
  assert.deepEqual(counts, [...counts].sort((a, b) => b - a), "counts must be non-increasing");
  // Kenji and Mara both share 2; Kenji comes first by name.
  const twos = ranked.filter((p) => p.shared.length === 2).map((p) => p.name);
  assert.deepEqual(twos, ["Kenji Mori", "Mara Okafor"]);
  assert.equal(ranked[0].name, "Lucia Ferraro");
});

test("rankPeople with no rooms keeps the original order and reports no overlap", () => {
  const ranked = rankPeople(DEMO_PEOPLE, []);
  assert.deepEqual(
    ranked.map((p) => p.id),
    DEMO_PEOPLE.map((p) => p.id)
  );
  assert.ok(ranked.every((p) => p.shared.length === 0));
});

test("rankPeople is repeatable: ranking the same input twice gives the same order", () => {
  const first = rankPeople(DEMO_PEOPLE, SAMPLE_SCHEDULE).map((p) => p.id);
  const second = rankPeople(DEMO_PEOPLE, SAMPLE_SCHEDULE).map((p) => p.id);
  assert.deepEqual(second, first);
});

test("filterPeople matches name, building and what they want, case-insensitively", () => {
  assert.deepEqual(filterPeople(DEMO_PEOPLE, "GPU", "").map((p) => p.id), ["mara", "hana"]);
  assert.deepEqual(filterPeople(DEMO_PEOPLE, "okafor", "").map((p) => p.id), ["mara"]);
  assert.deepEqual(filterPeople(DEMO_PEOPLE, "cofounder", "").map((p) => p.id), ["hana"]);
});

test("filterPeople treats pattern characters as plain text", () => {
  assert.deepEqual(filterPeople(DEMO_PEOPLE, "%", ""), []);
  assert.deepEqual(filterPeople(DEMO_PEOPLE, "_", ""), []);
  assert.deepEqual(filterPeople(DEMO_PEOPLE, "(", ""), []);
  assert.deepEqual(filterPeople(DEMO_PEOPLE, "   ", "").length, DEMO_PEOPLE.length, "blank query means no filter");
});

test("filterPeople combines the room filter with search, and an unknown room matches nobody", () => {
  assert.deepEqual(filterPeople(DEMO_PEOPLE, "agent", DOLGOV).map((p) => p.id), []);
  assert.deepEqual(filterPeople(DEMO_PEOPLE, "", "not-a-room"), []);
  assert.deepEqual(
    filterPeople(DEMO_PEOPLE, "", DOLGOV).map((p) => p.id).sort(),
    DEMO_PEOPLE.filter((p) => p.rooms.includes(DOLGOV)).map((p) => p.id).sort()
  );
});

test("the floor is exactly the high-signal rooms, so plenaries never appear as tiles", () => {
  assert.ok(DEMO_ROOMS.length > 0);
  assert.ok(DEMO_ROOMS.every((r) => r.highSignal));
  assert.ok(!DEMO_ROOMS.some((r) => r.type === "keynote"), "keynotes are plenary and must not be tiles");
  assert.ok(DEMO_ROOMS.some((r) => r.slug === KARE));
});

test("boardRows always pins the closest match to the top row, whatever the tick", () => {
  const ranked = rankPeople(DEMO_PEOPLE, SAMPLE_SCHEDULE);
  for (let offset = 0; offset < ranked.length * 2; offset++) {
    const rows = boardRows(ranked, offset, 4);
    assert.equal(rows[0], ranked[0], `tick ${offset} must keep the closest match on top`);
  }
});

test("boardRows rotates the other rows and never repeats someone within one tick", () => {
  const ranked = rankPeople(DEMO_PEOPLE, SAMPLE_SCHEDULE);
  const seen = new Set<string>();
  for (let offset = 0; offset < ranked.length; offset++) {
    const rows = boardRows(ranked, offset, 4);
    assert.equal(rows.length, 4);
    assert.equal(new Set(rows.map((r) => r.id)).size, rows.length, "no duplicate rows in one tick");
    rows.slice(1).forEach((r) => seen.add(r.id));
  }
  assert.equal(seen.size, ranked.length - 1, "every non-top attendee gets a turn on the board");
});

test("boardRows handles a short list and empty input without inventing rows", () => {
  assert.deepEqual(boardRows([], 3, 4), []);
  assert.deepEqual(boardRows(["only"], 5, 4), ["only"]);
  assert.deepEqual(boardRows(["a", "b"], 1, 4), ["a", "b"]);
  assert.deepEqual(boardRows(["a", "b", "c"], 0, 0), []);
});

test("isSampleTrack is true only while the track holds exactly the sample's rooms", () => {
  assert.equal(isSampleTrack(SAMPLE_SCHEDULE), true);
  assert.equal(isSampleTrack([...SAMPLE_SCHEDULE].reverse()), true, "order does not matter");
  assert.equal(isSampleTrack([]), false);
  assert.equal(isSampleTrack(toggleRoom(SAMPLE_SCHEDULE, GARRY)), false, "one room removed");
  assert.equal(isSampleTrack(toggleRoom(SAMPLE_SCHEDULE, "robotics-hardware-demos")), false, "one room added");
  assert.equal(isSampleTrack(toggleRoom(toggleRoom(SAMPLE_SCHEDULE, GARRY), GARRY)), true, "put back");
});
