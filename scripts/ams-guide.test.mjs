// The Amsterdam guide: only places I know, every place on the map with a road to it, and a picture for each.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import vm from "node:vm";
import { BEEN, LIST, PLACES, SEASONS, PLANS, STAY, OUT, KINDS } from "../src/data/amsterdam.mjs";

const read = (f) => readFileSync(f, "utf8"), map = JSON.parse(read("public/site/ams-map.json")), page = read("src/pages/amsterdam.astro"), guide = read("public/site/ams-guide.js");
const { SCENES } = vm.runInNewContext(`${read("public/site/amsterdam.js")}\n${read("public/site/ams-scenes.js")}\n;({ SCENES: AMS_SCENES })`, { console });
const way = (a, b) => map.way[`${a}-${b}`] ?? map.way[`${b}-${a}`], known = new Set(PLACES.map((p) => p.id));

test("every place is on the map, has a kind and a line, and only places I have been to have stars", () => {
  assert.equal(known.size, PLACES.length);
  for (const p of PLACES) { const [x, y] = map.at[p.id]; assert.ok(x > 0 && x < map.w && y > 0 && y < map.h, p.id); assert.ok(KINDS[p.kind] && p.line.length > 20, p.id); }
  for (const p of LIST) assert.equal(p.stars, 0, `${p.id} is not tried yet`);
  for (const p of BEEN) assert.ok([0, 4, 5].includes(p.stars), p.id);
});

test("there is a real road between any two places I have been to, and from the station", () => {
  const ids = ["centraal", ...BEEN.map((p) => p.id)];
  for (const [i, a] of ids.entries()) for (const b of ids.slice(i + 1)) { const w = way(a, b); assert.ok(w, `${a} to ${b}`); assert.ok(w[0] > 20 && w[0] < 12000 && w[1] >= 1 && w[1] < 60 && w[2].length >= 4, `${a} to ${b}`); }
});

test("plans and places to sleep only use places on the page, and every leg can be ridden, rain or not", () => {
  for (const wet of [false, true]) for (const d of PLANS.flatMap((p) => p.days).filter((d) => !d.out)) { const s = d.stops.filter(([, , r]) => !r || wet).map((x) => x[1]); for (const id of s) assert.ok(known.has(id), id); s.slice(1).forEach((b, i) => assert.ok(way(s[i], b), `${s[i]} to ${b}`)); }
  for (const [, id] of STAY) assert.ok(known.has(id), id);
});

test("every picture exists and draws dots at any moment", () => {
  for (const id of [...PLACES.map((p) => p.scene), ...OUT.map((o) => o.scene), "tulips", "lakes", "ferry", "lights"]) {
    assert.ok(SCENES.ids.includes(id), id);
    for (const t of [0, 1.7, 40.3]) { let n = 0; SCENES.paint({ fillRect() {}, beginPath() {}, fill() { n++; }, arc(x, y, r) { assert.ok([x, y, r].every(Number.isFinite) && r >= 0, `${id} at ${t}`); } }, id, 480, 280, t); assert.ok(n > 80, `${id} at ${t}: ${n}`); }
  }
});

test("the four seasons have readable text", () => {
  const lum = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  assert.deepEqual(Object.keys(SEASONS), ["spring", "summer", "autumn", "winter"]);
  for (const [k, s] of Object.entries(SEASONS)) { assert.ok(ratio(s.bg, s.ink) > 7, k); assert.ok(ratio(s.bg, s.soft) > 4.5, `${k} soft ${ratio(s.bg, s.soft)}`); assert.ok(page.includes(`data-season="${k}"] { --bg: ${s.bg}; --ink: ${s.ink}; --soft: ${s.soft};`), `${k} colours match the page`); }
});

test("no other site is asked for anything, and OpenStreetMap is credited", () => {
  assert.match(page, /openstreetmap\.org\/copyright/);
  assert.doesNotMatch(guide.replace(/https:\/\/www\.google\.com\/maps\/search/g, ""), /https?:\/\//);
  assert.ok(existsSync("public/og-amsterdam.png"));
});

test("the Travel page leads here", () => {
  assert.match(read("src/hours/hours.html"), /<a href="\{\{BASE\}\}amsterdam\/">/);
});
