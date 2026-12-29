import { test } from "node:test";
import assert from "node:assert/strict";
import { escapeLikePattern } from "./sql-like";

/** A small LIKE matcher with Postgres semantics: % and _ are wildcards, \ escapes the next character. */
function likeMatches(pattern: string, text: string): boolean {
  let re = "^";
  for (let i = 0; i < pattern.length; i++) {
    const ch = pattern[i];
    if (ch === "\\" && i + 1 < pattern.length) {
      re += pattern[++i].replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    } else if (ch === "%") {
      re += "[\\s\\S]*";
    } else if (ch === "_") {
      re += "[\\s\\S]";
    } else {
      re += ch.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    }
  }
  return new RegExp(re + "$", "i").test(text);
}

const search = (q: string) => `%${escapeLikePattern(q)}%`;

test("escapes the three characters with meaning in a LIKE pattern", () => {
  assert.equal(escapeLikePattern("50%"), "50\\%");
  assert.equal(escapeLikePattern("a_b"), "a\\_b");
  assert.equal(escapeLikePattern("c:\\tmp"), "c:\\\\tmp");
});

test("leaves ordinary text, quotes and punctuation alone", () => {
  assert.equal(escapeLikePattern("GPU kernels"), "GPU kernels");
  assert.equal(escapeLikePattern("it's (fine)"), "it's (fine)");
  assert.equal(escapeLikePattern(""), "");
});

test("a trailing backslash is escaped rather than left to escape the closing %", () => {
  assert.equal(escapeLikePattern("ends in \\"), "ends in \\\\");
  assert.ok(likeMatches(search("ends in \\"), "they ends in \\ here"));
});

test("a % in the search matches only a literal %, not every row", () => {
  assert.ok(likeMatches(search("50%"), "a 50% margin"));
  assert.ok(!likeMatches(search("50%"), "a 500 margin"));
  assert.ok(!likeMatches(search("%"), "anything at all"));
});

test("a _ in the search matches only a literal underscore", () => {
  assert.ok(likeMatches(search("a_b"), "the a_b kit"));
  assert.ok(!likeMatches(search("a_b"), "the axb kit"));
  assert.ok(!likeMatches(search("_"), "no underscore here"));
});

test("the escaped pattern still matches ordinary substrings case-insensitively", () => {
  assert.ok(likeMatches(search("gpu"), "Compiler for GPU kernels"));
  assert.ok(!likeMatches(search("gpu"), "Compiler for kernels"));
});
