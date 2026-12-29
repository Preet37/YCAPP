import { test } from "node:test";
import assert from "node:assert/strict";
import type { ReactElement, ReactNode } from "react";
import Link from "next/link";
import { SiteHeader } from "./site-header";

// SiteHeader is a plain element tree, so it can be inspected without a DOM. These pin the
// two header fixes: the phone nav must stay on one line, and the directory link must not
// prefetch (its page is per-viewer and was being fetched from every header render).

type Node = ReactNode;

function walk(node: Node, visit: (el: ReactElement<Record<string, unknown>>) => void) {
  if (Array.isArray(node)) return node.forEach((n) => walk(n, visit));
  if (!node || typeof node !== "object" || !("props" in node)) return;
  const el = node as ReactElement<Record<string, unknown>>;
  visit(el);
  walk(el.props.children as Node, visit);
}

function collect(predicate: (el: ReactElement<Record<string, unknown>>) => boolean) {
  const found: ReactElement<Record<string, unknown>>[] = [];
  walk(SiteHeader() as Node, (el) => {
    if (predicate(el)) found.push(el);
  });
  return found;
}

function textOf(node: Node): string {
  if (node === null || node === undefined || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join("");
  if (typeof node === "object" && "props" in node) return textOf((node as ReactElement<{ children?: Node }>).props.children);
  return "";
}

test("the directory link opts out of prefetching", () => {
  const links = collect((el) => el.type === Link && el.props.href === "/directory");
  assert.equal(links.length, 1, "exactly one directory link in the header");
  assert.equal(links[0].props.prefetch, false);
});

test("the demo link labels itself 'Demo' on phones and 'How it works' from sm up", () => {
  const link = collect((el) => el.type === Link && el.props.href === "/how-it-works")[0];
  assert.ok(link, "how-it-works link exists");
  const labels = (link.props.children as ReactElement<{ className?: string; children?: Node }>[]).map((el) => ({
    className: el.props.className ?? "",
    text: textOf(el.props.children),
  }));
  const phone = labels.find((l) => l.className.includes("sm:hidden"));
  const desktop = labels.find((l) => l.className.includes("hidden sm:inline"));
  assert.equal(phone?.text, "Demo");
  assert.equal(desktop?.text, "How it works");
});

test("the nav cannot wrap, and the bar has a fixed height, so phones keep one line", () => {
  const navs = collect((el) => el.type === "nav");
  assert.equal(navs.length, 1);
  assert.ok(String(navs[0].props.className).includes("whitespace-nowrap"));
  const bar = collect((el) => el.type === "div" && String(el.props.className).includes("h-14"));
  assert.equal(bar.length, 1, "the inner bar is h-14");
});
