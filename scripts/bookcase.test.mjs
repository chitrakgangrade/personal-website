// The bookcase on the Reading page: every book is in it once, on a board it fits on.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const read = (f) => readFileSync(`public/site/${f}`, "utf8"), page = readFileSync("src/hours/hours.html", "utf8");
const { BOOKS, KINDS, SPINES, caseRows } = vm.runInNewContext(`${["me.js", "stamps.js", "bindings.js", "bookcase.js"].map(read).join("\n")}\n;({ BOOKS, KINDS, SPINES, caseRows })`, {});

test("every book is in the case once, and no board is too full", () => {
  for (const room of [300, 335, 832, 1124]) {
    const rows = caseRows(room), all = rows.flatMap((r) => [...r.things].filter((b) => b.ornament == null));
    assert.equal(all.length, BOOKS.length); assert.equal(new Set(all.map((b) => b.i)).size, BOOKS.length);
    for (const r of rows) assert.ok(r.things.reduce((s, b) => s + b.w + 3 + (b.apart ? 24 : 0), -3) <= room, String(room));
    assert.deepEqual(all.filter((b) => b.name).map((b) => b.name).join(), KINDS.map((k) => k[1]).join());
  }
});
test("books side by side rarely wear the same cloth", () => {
  const all = caseRows(1124).flatMap((r) => [...r.things].filter((b) => b.ornament == null));
  assert.ok(all.filter((b, n) => n && SPINES[b.i].cloth === SPINES[all[n - 1].i].cloth).length <= 5);
});
test("the case is loaded before the page's own router, so the back button closes the case first", () => {
  assert.ok(page.indexOf("site/bookcase.js") > page.indexOf("site/bindings.js") && page.indexOf("site/bookcase.js") < page.indexOf('addEventListener("popstate", route)'));
});
test("the ribbon is on the books I gave five, and only there", () => {
  const loved = vm.runInNewContext(`${["me.js", "stamps.js", "bindings.js", "bookcase.js"].map(read).join("\n")}\n;BOOKS.map((b, i) => [b[9], caseLoved(i)])`, {});
  for (const [score, ribbon] of loved) assert.equal(ribbon, score === 5);
});
