// Play mode on the Travel page: every country is in it, every year fits the atlas, the map rarely moves, and nothing private slips in.
import { test } from "node:test"; import assert from "node:assert/strict"; import { readFileSync } from "node:fs"; import vm from "node:vm";
const read = (f) => readFileSync(new URL("../public/site/" + f, import.meta.url), "utf8");
const { SCENES, HOMES, STANDS, YEARS_OFF, FINALE, ATLAS } = vm.runInNewContext(read("me.js") + "\n" + read("play.js") + "\n;({ SCENES, HOMES, STANDS, YEARS_OFF, FINALE, ATLAS })", {});
const stops = SCENES.flatMap((s) => s[5].map((p) => [s[0], ...p]));
test("every country in the atlas is in play mode, and no others", () => {
  assert.deepEqual([...new Set([...stops.map((s) => s[1]), ...HOMES.map((h) => h[0])])].sort(), Array.from(ATLAS, (a) => a[0]).sort());
  assert.ok(FINALE[1].startsWith(ATLAS.length + " countries"));
});
test("the years run forward and fit the atlas", () => {
  let last = 0; for (const s of SCENES) { assert.ok(s[0] >= last, s[3]); last = s[0]; }
  for (const [y, c] of stops) { const a = ATLAS.find((r) => r[0] === c); if (a[1] !== "Home") assert.ok(y >= a[3] && y <= a[4], `${c} in ${y}`); }
  for (const a of ATLAS) if (a[1] !== "Home") assert.ok(stops.some((s) => s[1] === a[0] && s[0] === a[3]), `${a[0]} starts in ${a[3]}`);
  assert.equal(stops[0][2], "New York"); assert.equal(stops[1][2], "Taipei");
});
test("every stop is inside its picture, and the picture changes less than once a scene", () => {
  for (const [y, view, , title, , pts] of SCENES) { const [w, s, e, n] = STANDS[view]; for (const [, label, lon, lat] of pts) assert.ok(lon > w && lon < e && lat > s && lat < n, `${label} in ${y}, ${title}`); }
  assert.ok(SCENES.filter((s, i) => i && s[1] !== SCENES[i - 1][1]).length <= 15);
});
test("the words stay short and public", () => {
  for (const s of SCENES) assert.ok(s[4].length < 112, s[4]);
  const text = JSON.stringify(SCENES).toLowerCase(); for (const w of ["alpi", "stripe", "booking", "knee", "january", "february", "april", "august", "september", "october", "november", "december"]) assert.ok(!text.includes(w), w);
  for (const y of YEARS_OFF) assert.ok(SCENES.filter((s) => s[0] === y).every((s) => s[2] === "line"), "a year off is one long line");
});
test("no name in play.js is already taken on the page, or it would not start", () => {
  const names = (t) => [...t.matchAll(/^\s{0,2}(?:const|let) (\w+)\s*=/gm)].map((m) => m[1]);
  const page = readFileSync(new URL("../src/hours/hours.html", import.meta.url), "utf8"), top = (t) => [...t.matchAll(/^const (\w+)\s*=/gm)].map((m) => m[1]);
  const taken = new Set([...names(page), ...top(read("me.js")), ...top(read("songs.js")), ...top(read("reading.js"))]);
  for (const n of [...top(read("play.js")), ...top(read("world.js"))]) assert.ok(!taken.has(n), n);
});
