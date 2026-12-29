import { test } from "node:test";
import assert from "node:assert/strict";
import { verifyCredential } from "./ai";
import { checkFailure, stripAnsi } from "./check-failure";

// Regression: with an expired gateway login, sign-up showed attendees the SDK's terminal
// output ("[1m[31mUnauthenticated request to AI Gateway…") and told them to try again.

/** The error the SDK really throws when the gateway turns this app's login away. */
async function gatewayLoginError(nodeEnv: string): Promise<unknown> {
  const env = process.env as Record<string, string | undefined>;
  const before = { fetch: globalThis.fetch, key: env.AI_GATEWAY_API_KEY, node: env.NODE_ENV };
  env.AI_GATEWAY_API_KEY = "not-a-real-key";
  env.NODE_ENV = nodeEnv;
  globalThis.fetch = async () =>
    Response.json({ error: { message: "Invalid token", type: "authentication_error" } }, { status: 401 });
  try {
    await verifyCredential(Buffer.from([0x89, 0x50, 0x4e, 0x47]), "image/png", "Sample Attendee");
  } catch (error) {
    return error;
  } finally {
    globalThis.fetch = before.fetch;
    if (before.key === undefined) delete env.AI_GATEWAY_API_KEY;
    else env.AI_GATEWAY_API_KEY = before.key;
    if (before.node === undefined) delete env.NODE_ENV;
    else env.NODE_ENV = before.node;
  }
  assert.fail("the gateway refused the login, so the check must throw");
}

const DEVELOPER_ONLY = /\u001b|\[\d+m|API_KEY|gateway|vercel|https?:/i;

test("a refused gateway login never shows an attendee setup text or colour codes", async () => {
  const failure = checkFailure(await gatewayLoginError("production"), false);
  assert.doesNotMatch(failure.message, DEVELOPER_ONLY);
  assert.match(failure.message, /not with your badge/);
  assert.match(failure.message, /Nothing was saved/);
  assert.equal(failure.detail, null);
});

test("in development the same failure says how to fix the login, without colour codes", async () => {
  const failure = checkFailure(await gatewayLoginError("development"), true);
  assert.doesNotMatch(failure.message, DEVELOPER_ONLY);
  assert.match(failure.detail ?? "", /vercel login/);
  assert.match(failure.detail ?? "", /AI_GATEWAY_API_KEY/);
  assert.doesNotMatch(failure.detail ?? "", /\u001b|\[\d+m/);
});

test("any other breakdown asks for another try, and keeps its cause to development", () => {
  const timeout = new Error("\u001b[31mconnect ETIMEDOUT 10.0.0.1:443\u001b[0m");
  const shown = checkFailure(timeout, false);
  assert.match(shown.message, /try again in a minute/);
  assert.doesNotMatch(shown.message, /ETIMEDOUT/);
  assert.equal(shown.detail, null);
  assert.equal(checkFailure(timeout, true).detail, "connect ETIMEDOUT 10.0.0.1:443");
});

test("thrown values that are not errors still give a readable line", () => {
  for (const thrown of [undefined, null, "boom", 42, {}]) {
    assert.match(checkFailure(thrown, false).message, /didn't finish/);
  }
  assert.equal(checkFailure("   ", true).detail, null, "a blank cause is not worth showing");
});

test("stripAnsi removes colour codes and leaves ordinary brackets alone", () => {
  assert.equal(stripAnsi("\u001b[1m\u001b[31mNo\u001b[0m entry"), "No entry");
  assert.equal(stripAnsi("rooms[0] and [31m"), "rooms[0] and [31m");
});
