import { test } from "node:test";
import assert from "node:assert/strict";
import { attemptEffect } from "./onboarding-policy";

// Regression: a refused new badge from someone already verified used to overwrite their
// profile with verified=false, which dropped them out of the directory.
test("a refused badge from a verified attendee leaves their profile alone", () => {
  assert.equal(attemptEffect({ verified: true }, false), "record-only");
});

test("a passing badge from a verified attendee refreshes their profile", () => {
  assert.equal(attemptEffect({ verified: true }, true), "update");
});

test("a first attempt creates a profile whether or not it passes", () => {
  assert.equal(attemptEffect(null, true), "create");
  assert.equal(attemptEffect(null, false), "create");
});

test("someone not yet verified may be rewritten by a refused attempt, since they are not listed anyway", () => {
  assert.equal(attemptEffect({ verified: false }, false), "update");
  assert.equal(attemptEffect({ verified: false }, true), "update");
});
