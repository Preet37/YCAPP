import { test } from "node:test";
import assert from "node:assert/strict";
import { NETWORK_FAILURE, SIGNED_OUT_OUTCOME, outcomeFromResponse } from "./onboarding-result";

test("a sign-in redirect tells the person to sign in again and keeps their answers", () => {
  assert.equal(SIGNED_OUT_OUTCOME.kind, "unavailable");
  assert.match(SIGNED_OUT_OUTCOME.kind === "unavailable" ? SIGNED_OUT_OUTCOME.message : "", /sign in again/i);
  assert.match(SIGNED_OUT_OUTCOME.kind === "unavailable" ? SIGNED_OUT_OUTCOME.message : "", /answers are still here/);
});

test("success is the route's own { ok: true }", () => {
  assert.deepEqual(outcomeFromResponse(200, { ok: true }), { kind: "success" });
});

test("a 2xx without { ok: true } is not a success: a followed sign-in page must not look like a saved profile", () => {
  // Regression: a redirect to the sign-in page came back as 200 HTML and was treated as saved.
  assert.deepEqual(outcomeFromResponse(200, "<html>Sign in</html>"), { kind: "error", detail: null });
  assert.deepEqual(outcomeFromResponse(200, null), { kind: "error", detail: null });
  assert.deepEqual(outcomeFromResponse(201, { ok: "yes" }), { kind: "error", detail: null });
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

test("401 from the route is a signed-out outcome that says to sign in again, not a generic failure", () => {
  // Regression: the middleware used to redirect signed-out API calls to Clerk, which the browser
  // could not read, so the person only saw "That didn't go through." Now the route answers 401.
  assert.deepEqual(outcomeFromResponse(401, { error: "Unauthorized" }), SIGNED_OUT_OUTCOME);
  assert.deepEqual(outcomeFromResponse(401, null), SIGNED_OUT_OUTCOME);
});
