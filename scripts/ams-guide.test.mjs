// The Amsterdam guide: only places I know, every place on the map with a road to it, and a picture for each.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import vm from "node:vm";
import { BEEN, SAVED, SIGHTS, AREAS, PLACES, ALL, MINE, SEASONS, PLANS, STAY, OUT, BIKE, KINDS, PARTS, BEFORE, FESTIVALS } from "../src/data/amsterdam.mjs";

const read = (f) => readFileSync(f, "utf8"), map = JSON.parse(read("public/site/ams-map.json")), page = read("src/amsterdam/Shell.astro"), guide = read("public/site/ams-guide.js");
const { SCENES } = vm.runInNewContext(`${read("public/site/amsterdam.js")}\n${read("public/site/ams-scenes.js")}\n${read("public/site/ams-more.js")}\n;({ SCENES: AMS_SCENES })`, { console });
const way = (a, b) => map.way[`${a}-${b}`] ?? map.way[`${b}-${a}`], known = new Set(PLACES.map((p) => p.id));

test("every place is on the map, has a kind and a line, and only places I have been to have stars", () => {
  assert.equal(known.size, PLACES.length);
  for (const p of PLACES) { const [x, y] = map.at[p.id]; assert.ok(x > 0 && x < map.w && y > 0 && y < map.h, p.id); assert.ok(KINDS[p.kind] && p.line.length > 20, p.id); }
  for (const p of SAVED) { assert.equal(p.stars, 0, p.id); assert.doesNotMatch(p.line, /\bI\b|\bmy\b/, `${p.id} must not sound as if I have been`); }
  assert.deepEqual(AREAS.flatMap((a) => a.ids).sort(), [...known].sort(), "every place is in exactly one part of town");
  for (const p of SIGHTS) assert.ok(p.sight && p.stars === 0, `${p.id} is a landmark, not a review`);
  for (const p of BEEN) assert.ok([0, 4, 5].includes(p.stars), p.id);
});

test("there is a real road between any two places I have been to, and from the station", () => {
  const ids = ["centraal", ...BEEN.map((p) => p.id)];
  for (const [i, a] of ids.entries()) for (const b of ids.slice(i + 1)) { const w = way(a, b); assert.ok(w, `${a} to ${b}`); assert.ok(w[0] > 20 && w[0] < 12000 && w[1] >= 1 && w[1] < 60 && w[2].length >= 4, `${a} to ${b}`); }
});

test("plans and places to sleep only use places on the page, and every place can be reached by road from every other", () => {
  for (const wet of ["rain", "dry"]) for (const d of PLANS.flatMap((p) => p.days).filter((d) => !d.out)) { const s = d.stops.filter(([, , only]) => !only || only === wet).map((x) => x[1]); assert.ok(s.length >= 5 && new Set(s).size === s.length); for (const id of s) assert.ok(known.has(id), id); }
  for (const [, id] of STAY) assert.ok(AREAS.some((a) => a.id === id), id);
  const next = {}; for (const k of Object.keys(map.way)) { const [a, b] = k.split("-"); (next[a] ??= []).push(b); (next[b] ??= []).push(a); }
  const got = new Set(["centraal"]), open = ["centraal"]; while (open.length) for (const n of next[open.pop()] ?? []) if (!got.has(n)) { got.add(n); open.push(n); }
  for (const id of known) assert.ok(got.has(id), id);
});

test("a day is not only food: every plan has things to look at and somewhere to sit outside", () => {
  const kind = Object.fromEntries(PLACES.map((p) => [p.id, p.kind]));
  for (const d of PLANS.at(-1).days.filter((d) => !d.out)) { const k = d.stops.filter(([, , only]) => only !== "rain").map(([, id]) => kind[id]); assert.ok(k.includes("out") && k.filter((x) => x === "eat" || x === "coffee").length <= 3, d.title); }
});

test("every picture exists and draws dots at any moment", () => {
  for (const id of [...PLACES.map((p) => p.scene), ...ALL.map((p) => p.scene), ...OUT.map((o) => o.scene), ...BIKE.map((b) => b[2]), ...PARTS.map((p) => p.scene), ...FESTIVALS.map((f) => f.scene), ...BEFORE.flatMap((g) => g.cards.map((c) => c[2])), "robot", "tulips", "lakes", "ferry", "lights"]) {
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
  assert.doesNotMatch(guide.replace(/https:\/\/www\.google\.com\/maps\/(search|dir)/g, ""), /https?:\/\//);
  assert.ok(existsSync("public/og-amsterdam.png"));
});

test("the Travel page leads here", () => {
  assert.match(read("src/hours/hours.html"), /href="\{\{BASE\}\}amsterdam\/"/);
});

test("every place has its own picture", () => { const l = PLACES.map((p) => p.scene); assert.equal(new Set(l).size, l.length); });

test("the guide only recommends places I have been to and love", () => {
  for (const p of PLACES) assert.equal(MINE[p.id], "love", p.id);
  for (const d of PLANS.flatMap((p) => p.days)) for (const [, id] of d.stops ?? []) assert.ok(known.has(id), `${id} is in a plan`);
  assert.ok(PLACES.every((p) => !p.saved)); assert.ok(PLACES.length < ALL.length);
  const text = read("src/utils/agent-text.mjs"); assert.doesNotMatch(text, /AMS\.(SAVED|SIGHTS|BEEN)/, "the version for an AI says the same");
});

test("the first page stays short: every part has its own page and its own door", () => {
  const first = read("src/pages/amsterdam/index.astro"); assert.ok(first.split("\n").length < 90); assert.match(first, /PARTS\.map/); assert.match(first, /data-season=\{k\}/); assert.doesNotMatch(first, /FESTIVALS|BEFORE|AREAS|STAY/);
  for (const p of PARTS) assert.match(read(`src/pages/amsterdam/${p.id}.astro`), new RegExp(`part="${p.id}"`));
  for (const old of ["bike", "ride", "play", "places", "stay", "skip", "boat", "out", "festivals"]) assert.match(first, new RegExp(`${old}: "`), `#${old} still leads somewhere`);
});

test("before you land: every card has words, its own picture and a safe link", () => {
  const pics = BEFORE.flatMap((g) => g.cards.map((c) => c[2])); assert.equal(new Set(pics).size, pics.length); assert.ok(pics.length >= 18);
  for (const [name, line, , url] of BEFORE.flatMap((g) => g.cards)) { assert.ok(line.length > 20 && line.length < 190, `${name}: ${line.length}`); if (url) assert.match(url, /^https:\/\//); }
});
