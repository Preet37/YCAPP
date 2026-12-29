/**
 * How the onboarding form reads the server's answer. One value holds the whole outcome, so
 * a message from an earlier attempt cannot survive into a later one.
 */
export type SubmitOutcome =
  | { kind: "success" }
  | { kind: "rejected"; reason: string }
  /** The badge check itself is down, so the badge was never judged. */
  | { kind: "unavailable"; message: string; detail: string | null }
  | { kind: "error"; detail: string | null };

const FALLBACK_REASON = "That credential could not be verified.";

export function outcomeFromResponse(status: number, body: unknown): SubmitOutcome {
  const data: Record<string, unknown> =
    body !== null && typeof body === "object" ? (body as Record<string, unknown>) : {};
  // Success needs the route's own `{ ok: true }`. A 2xx with any other body (for example a
  // sign-in page that a redirect was followed to) must not send the person to the directory.
  if (status >= 200 && status < 300) {
    return data.ok === true ? { kind: "success" } : { kind: "error", detail: null };
  }
  // The route answers a signed-out request with 401 (the middleware no longer redirects API calls).
  if (status === 401) {
    return SIGNED_OUT_OUTCOME;
  }
  if (status === 422) {
    const reason = typeof data.reason === "string" && data.reason.trim() ? data.reason : FALLBACK_REASON;
    return { kind: "rejected", reason };
  }
  const detail = typeof data.detail === "string" && data.detail ? data.detail : null;
  // A 503 without our message came from the host rather than the badge check.
  if (status === 503 && typeof data.message === "string" && data.message.trim()) {
    return { kind: "unavailable", message: data.message, detail };
  }
  return { kind: "error", detail };
}

/** A request that never got an answer (network failure) is an error with no detail to show. */
export const NETWORK_FAILURE: SubmitOutcome = { kind: "error", detail: null };

/**
 * The API sends a signed-out request to the sign-in page, and the browser follows that
 * redirect. Without this the person would be shown as saved, or thrown back to the
 * directory, and lose the page they were on.
 */
export const SIGNED_OUT_OUTCOME: SubmitOutcome = {
  kind: "unavailable",
  message:
    "Your sign-in has expired. Sign in again, then press Join the directory. Your answers are still here.",
  detail: null,
};
