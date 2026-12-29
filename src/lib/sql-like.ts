/**
 * Makes user text safe to put inside a LIKE/ILIKE pattern. In Postgres, `%` and `_` are
 * wildcards and `\` is the default escape character, so each of them is escaped to match
 * itself literally. Wrap the result in `%...%` yourself if you want a substring match.
 */
export function escapeLikePattern(text: string): string {
  return text.replace(/[\\%_]/g, (ch) => `\\${ch}`);
}
