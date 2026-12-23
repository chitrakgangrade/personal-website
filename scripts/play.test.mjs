// Play mode on the Travel page: every country is in it, every year fits the atlas, and nothing private slips in.
import { test } from "node:test"; import assert from "node:assert/strict"; import { readFileSync } from "node:fs"; import vm from "node:vm";
const read = (f) => readFileSync(new URL("../public/site/" + f, import.meta.url), "utf8");
const { STOPS, HOMES, YEARS_OFF, LAST_LINE, ATLAS, WORLD } = vm.runInNewContext(read("me.js") + "\n" + read("world.js") + "\n" + read("play.js") + "\n;({ STOPS, HOMES, YEARS_OFF, LAST_LINE, ATLAS, WORLD })", {});
test("every country in the atlas is in play mode, and no others", () => {
  const seen = new Set([...STOPS.map((s) => s[1]).filter(Boolean), ...HOMES.map((h) => h[0])]);
  assert.deepEqual([...seen].sort(), Array.from(ATLAS, (a) => a[0]).sort()); assert.ok(LAST_LINE[1].startsWith(ATLAS.length + " countries"));
});
test("the years run forward and fit the atlas", () => {
  let last = 0; for (const [y, c, title] of STOPS) { assert.ok(y >= last, title); last = y; if (!c) continue; const a = ATLAS.find((r) => r[0] === c); if (a[1] !== "Home") assert.ok(y >= a[3] && y <= a[4], `${c} in ${y}`); }
  for (const a of ATLAS) if (a[1] !== "Home") assert.ok(STOPS.some((s) => s[1] === a[0] && s[0] === a[3]), `${a[0]} starts in ${a[3]}`);
  assert.equal(new Set(STOPS.map((s) => s[0])).size, last - 2013 + 1);
});
test("points are on the map, and the text stays short and public", () => {
  for (const [, , title, line, pts] of STOPS) { for (const [lon, lat] of pts) assert.ok(lon > WORLD.x && lon < WORLD.x + WORLD.cols * WORLD.step && Math.abs(lat) < 72, title); assert.ok(line.length < 90, line); }
  const text = JSON.stringify(STOPS).toLowerCase(); for (const w of ["alpi", "stripe", "booking", "knee", "january", "february", "april", "august", "september", "october", "november", "december"]) assert.ok(!text.includes(w), w);
  for (const y of YEARS_OFF) assert.equal(STOPS.find((s) => s[0] === y)[1], null);
});
