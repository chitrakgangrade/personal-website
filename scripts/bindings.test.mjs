// The books on the Reading shelf: each one gets a cloth, a binding and an ink that can be read on it.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const read = (f) => readFileSync(`public/site/${f}`, "utf8");
const { BOOKS, KINDS, CLOTH, DYES, BINDINGS, BOUND, MARKS, SPINES, ROOM, spineOf } = vm.runInNewContext(`${read("me.js")}\n${read("stamps.js")}\n${read("bindings.js")}\n;({ BOOKS, KINDS, CLOTH, DYES, BINDINGS, BOUND, MARKS, SPINES, ROOM, spineOf })`, {});
const css = readFileSync("src/hours/hours.html", "utf8");
const light = (hex) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= .03928 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4)); return .2126 * r + .7152 * g + .0722 * b; };

test("the ink can be read on every cloth", () => { for (const [name, [bg, ink]] of Object.entries(CLOTH)) { const [a, b] = [light(bg), light(ink)].sort((x, y) => y - x); assert.ok((a + .05) / (b + .05) >= 4.5, name); } });
test("every colour and every kind of book has something to wear, and the page knows how to draw it", () => {
  for (const b of BOOKS) assert.ok(DYES[b[3]], b[0]);
  for (const [k] of KINDS) for (const b of BINDINGS[k]) { assert.ok(ROOM[b], b); assert.match(css, new RegExp(`\\.${b}\\b`), b); }
});
test("the ones chosen by hand are on the shelf", () => { for (const [title, [cloth, binding]] of Object.entries(BOUND)) { assert.ok(BOOKS.some((b) => b[0] === title), title); assert.ok(CLOTH[cloth] && ROOM[binding], title); } });
test("every stamp belongs to a book, is in one colour and is not used twice", () => {
  for (const [title, m] of Object.entries(MARKS)) { assert.ok(BOOKS.some((b) => b[0] === title), title); assert.doesNotMatch(m, /#|rgb|fill="(?!currentColor)/, title); }
  assert.equal(new Set(Object.values(MARKS)).size, Object.keys(MARKS).length);
});
test("no two neighbours wear the same cloth unless they were chosen by hand, and about a third of the shelf is quiet", () => {
  SPINES.forEach((s, i) => { if (i && s.cloth === SPINES[i - 1].cloth) assert.ok(BOUND[BOOKS[i][0]] || BOUND[BOOKS[i - 1][0]], `${BOOKS[i][0]} after ${BOOKS[i - 1][0]}`); });
  const quiet = SPINES.filter((s) => s.binding === "line").length / SPINES.length; assert.ok(quiet > .2 && quiet < .4, String(quiet));
  BOOKS.forEach((b, i) => assert.equal(spineOf(i).html.replace(/<br>/g, " ").match(/<span>(.*?)<\/span>/)[1], b[0]));
});
