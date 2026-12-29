import { test } from "node:test";
import assert from "node:assert/strict";
import { VISION_MODEL } from "./ai";

// Regression: the badge check used anthropic/claude-sonnet-5, which the AI Gateway's free tier
// refuses with a 403 ("Free tier users do not have access to this model"), so every check failed.
// Models confirmed to answer free-tier gateway accounts (probed live with a text request).
const FREE_TIER_MODELS = [
  "google/gemini-2.5-flash",
  "google/gemini-2.5-flash-lite",
  "openai/gpt-4o-mini",
  "openai/gpt-4.1-nano",
];

test("the badge check runs on a model the free tier can call", () => {
  assert.ok(
    FREE_TIER_MODELS.includes(VISION_MODEL),
    `${VISION_MODEL} is not on the free-tier list; the check would fail with a 403`
  );
});
