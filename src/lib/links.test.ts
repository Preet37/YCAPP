import { test } from "node:test";
import assert from "node:assert/strict";
import { normalizeLink } from "./links";

test("a bare domain gets https, and a full address is kept as typed", () => {
  assert.equal(normalizeLink("mysite.com"), "https://mysite.com/");
  assert.equal(normalizeLink("  www.example.org/about  "), "https://www.example.org/about");
  assert.equal(normalizeLink("https://linkedin.com/in/you"), "https://linkedin.com/in/you");
  assert.equal(normalizeLink("http://example.com"), "http://example.com/");
});

test("blank, missing or non-string input is no link", () => {
  for (const value of ["", "   ", null, undefined, 42, {}]) {
    assert.equal(normalizeLink(value), null);
  }
});

test("malformed input is refused rather than saved as a dead link", () => {
  assert.equal(normalizeLink("https://"), null);
  assert.equal(normalizeLink("not a site"), null);
  assert.equal(normalizeLink("https://exa mple.com"), null);
  assert.equal(normalizeLink("mailto:me@example.com"), null);
  assert.equal(normalizeLink("javascript:alert(1)"), null);
});
