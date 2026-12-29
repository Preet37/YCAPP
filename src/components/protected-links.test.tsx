import { test } from "node:test";
import assert from "node:assert/strict";
import type { ReactElement, ReactNode } from "react";
import Link from "next/link";

// Pages behind sign-in redirect signed-out visitors to another site, so prefetching them
// from the home page only produced failed cross-origin requests in the console.

type LinkProps = { href?: string; prefetch?: boolean; children?: ReactNode };

function linksIn(node: ReactNode): LinkProps[] {
  if (Array.isArray(node)) return node.flatMap(linksIn);
  if (!node || typeof node !== "object" || !("props" in node)) return [];
  const el = node as ReactElement<LinkProps>;
  return [...(el.type === Link ? [el.props] : []), ...linksIn(el.props.children)];
}

test("home page links to sign-in-protected pages do not prefetch", async () => {
  // Read once at import, and it decides whether the sign-up link is drawn at all.
  process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY ??= "pk_test_placeholder";
  const { default: Home } = await import("@/app/page");
  const links = linksIn(Home());
  for (const href of ["/onboarding", "/directory"]) {
    const found = links.filter((l) => l.href === href);
    assert.equal(found.length, 1, `one home page link to ${href}`);
    assert.equal(found[0].prefetch, false, `${href} must not prefetch`);
  }
});
