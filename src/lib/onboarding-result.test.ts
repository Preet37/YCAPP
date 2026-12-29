import { test } from "node:test";
import assert from "node:assert/strict";
import { NETWORK_FAILURE, outcomeFromResponse } from "./onboarding-result";

test("any 2xx is a success, whatever the body says", () => {
  assert.deepEqual(outcomeFromResponse(200, { ok: true }), { kind: "success" });
  assert.deepEqual(outcomeFromResponse(201, null), { kind: "success" });
});

test("422 is a rejection and shows the server's reason", () => {
  assert.deepEqual(outcomeFromResponse(422, { reason: "printed with someone else's name" }), {
    kind: "rejected",
    reason: "printed with someone else's name",
  });
});

test("422 with a missing, blank or non-string reason falls back to a readable line", () => {
  const fallback = "That credential could not be verified.";
  assert.deepEqual(outcomeFromResponse(422, {}), { kind: "rejected", reason: fallback });
  assert.deepEqual(outcomeFromResponse(422, { reason: "   " }), { kind: "rejected", reason: fallback });
  assert.deepEqual(outcomeFromResponse(422, { reason: 42 }), { kind: "rejected", reason: fallback });
  assert.deepEqual(outcomeFromResponse(422, null), { kind: "rejected", reason: fallback });
});

test("500 carries the server's detail when there is one", () => {
  assert.deepEqual(outcomeFromResponse(500, { error: "Onboarding failed", detail: "blob 503" }), {
    kind: "error",
    detail: "blob 503",
  });
});

test("malformed or non-JSON error bodies give an error with no detail, never a crash", () => {
  assert.deepEqual(outcomeFromResponse(500, null), { kind: "error", detail: null });
  assert.deepEqual(outcomeFromResponse(500, "<html>502 bad gateway</html>"), { kind: "error", detail: null });
  assert.deepEqual(outcomeFromResponse(502, { detail: 7 }), { kind: "error", detail: null });
  assert.deepEqual(outcomeFromResponse(400, { detail: "" }), { kind: "error", detail: null });
});

test("a network failure is an error with no detail", () => {
  assert.deepEqual(NETWORK_FAILURE, { kind: "error", detail: null });
});

test("503 with our message means the check is down, not that the badge was refused", () => {
  assert.deepEqual(outcomeFromResponse(503, { message: "The badge check isn't working.", detail: null }), {
    kind: "unavailable",
    message: "The badge check isn't working.",
    detail: null,
  });
  assert.deepEqual(outcomeFromResponse(503, { message: "Down.", detail: "Run `vercel login`" }), {
    kind: "unavailable",
    message: "Down.",
    detail: "Run `vercel login`",
  });
});

test("503 from the host, without a usable message, is an ordinary error", () => {
  for (const body of [null, "<html>503</html>", {}, { message: "  " }, { message: 7 }]) {
    assert.deepEqual(outcomeFromResponse(503, body), { kind: "error", detail: null });
  }
});
