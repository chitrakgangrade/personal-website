// The clock and the sentence about my day are on every side of the site. Tinkering once hid them, and nobody noticed for a while.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const page = readFileSync("src/hours/hours.html", "utf8"), css = page.slice(0, page.indexOf("</style>"));

test("no side hides the clock or the sentence under it", () => {
  assert.match(page, /id="led"/); assert.match(page, /id="note"/);
  for (const [, who, what] of css.matchAll(/([^{}]*#(?:led|note)\b[^{}]*)\{([^}]*)\}/g)) assert.ok(!(who.includes("data-face") && /display:\s*none|visibility:\s*hidden/.test(what)), who.trim());
});
