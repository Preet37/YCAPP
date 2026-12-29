/**
 * What a new badge attempt is allowed to change on an account. Kept separate from the route
 * so the rule can be tested without a database.
 *
 * - `create`: first attempt, so a new profile row is inserted.
 * - `update`: the profile is rewritten with what was just submitted. This covers a passing
 *   attempt, and a refused attempt from someone who is not verified yet (they are not in
 *   the directory either way).
 * - `record-only`: a refused attempt from someone who is already verified. Their profile,
 *   rooms and embedding stay exactly as they were. Only the attempt itself is logged.
 */
export type AttemptEffect = "create" | "update" | "record-only";

export function attemptEffect(
  existing: { verified: boolean } | null,
  passesVerification: boolean
): AttemptEffect {
  if (!existing) return "create";
  if (passesVerification) return "update";
  return existing.verified ? "record-only" : "update";
}
