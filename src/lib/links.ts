/**
 * Turns what a person typed into a link the directory can use. "mysite.com" becomes
 * "https://mysite.com"; without a scheme the browser would treat it as a path on this site.
 * Blank input is no link at all. Anything that is not a web address is refused (null) so it
 * is never saved as a link that goes nowhere.
 */
export function normalizeLink(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  const withScheme = /^[a-z][a-z\d+.-]*:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;

  let url: URL;
  try {
    url = new URL(withScheme);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  // "mailto:me@example.com" read as a web address would be user "mailto" at example.com.
  if (url.username || url.password) return null;
  if (!url.hostname.includes(".") && url.hostname !== "localhost") return null;
  return url.toString();
}
