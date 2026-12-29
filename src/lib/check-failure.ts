/**
 * What to say when the badge check itself breaks, as opposed to refusing a badge.
 *
 * The check runs on the Vercel AI Gateway. When the gateway can't be reached or won't
 * accept this app's login, the SDK's error is written for a developer's terminal: colour
 * codes, environment variable names, setup links. None of that helps someone holding a
 * badge, so attendees get plain words and the setup advice is kept to development.
 *
 * The check runs before anything is stored, so "nothing was saved" is always true here.
 */
export type CheckFailure = { message: string; detail: string | null };

const SIGNED_OUT_MESSAGE =
  "The badge check isn't working right now. That's a problem on our side, not with your badge. Nothing was saved, and your answers are still here, so please try again later.";

const INTERRUPTED_MESSAGE =
  "The badge check didn't finish. Nothing was saved, and your answers are still here, so try again in a minute.";

const SIGNED_OUT_FIX =
  "Development only: this app can't sign in to the Vercel AI Gateway. Run `vercel login`, then `vercel env pull .env.local`, and restart the dev server. Or add an AI_GATEWAY_API_KEY to .env.local.";

/** Removes terminal colour codes, which browsers print as stray "[31m" text. */
export function stripAnsi(text: string): string {
  return text.replace(/\u001b\[[0-9;]*[A-Za-z]/g, "");
}

/** The SDK names this error differently in development and production, so check both. */
function isGatewayLoginError(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  if (error.name === "GatewayAuthenticationError") return true;
  return error.name === "GatewayError" && /^unauthenticated/i.test(stripAnsi(error.message));
}

export function checkFailure(error: unknown, isDevelopment: boolean): CheckFailure {
  if (isGatewayLoginError(error)) {
    return { message: SIGNED_OUT_MESSAGE, detail: isDevelopment ? SIGNED_OUT_FIX : null };
  }
  const raw = stripAnsi(error instanceof Error ? error.message : String(error)).trim();
  return { message: INTERRUPTED_MESSAGE, detail: isDevelopment && raw ? raw : null };
}
