// The ride through the drawn city: every day has a whole road, stops you can reach, squares to build, and nothing in the way.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { RIDES, ALL as PLACES, PLACES as LOVED } from "../src/data/amsterdam.mjs";
import { roadOf, room } from "../src/ride/life.js";
import { NAMED, wordOf } from "../src/ride/look.js";

const DIR = "public/site/city/", json = (f) => JSON.parse(readFileSync(DIR + f, "utf8")), city = json("city.json"), page = readFileSync("src/pages/amsterdam/ride.astro", "utf8"), known = new Set(PLACES.map((p) => p.id)), days = RIDES;
const cells = {}; for (const f of city.files) Object.assign(cells, json(`${f}.json`));
const each = (key, fn) => { for (const [k, c] of Object.entries(cells)) { const [i, j] = k.split("_").map(Number); for (const q of c[key] ?? []) fn(q, (v) => i * city.cell + v / 10, (v) => j * city.cell + v / 10); } };
const rides = days.flatMap((d) => [false, true].map((wet) => { const t = json(`${d.ride}${wet ? "-rain" : ""}.json`); return { d, wet, t, road: roadOf(t), name: `${d.ride}${wet ? " in the rain" : ""}` }; }));

test("each day rides the stops from the guide, in order, dry and wet", () => {
  for (const { d, wet, t, road, name } of rides) { const want = d.stops.filter(([, , only]) => !only || (only === "rain") === wet).map((s) => s[1]); assert.deepEqual(t.ids, want, name); assert.equal(t.ends.length, want.length); t.ends.forEach((e, i) => { if (i) assert.ok(e > t.ends[i - 1] + 50, `${name} ${want[i]}`); const [x, z] = city.places[want[i]], p = road.at(e); assert.ok(Math.hypot(p.x - x, p.z - z) < 95, `${name} ${want[i]}: ${Math.hypot(p.x - x, p.z - z).toFixed(0)} m`); }); for (const s of t.signs) assert.ok(known.has(s[0]), s[0]); console.log(`${name}: ${(road.all / 1000).toFixed(1)} km, ${want.length} stops, ${t.signs.length} places near the road`); }
});

test("the road is in one piece, and every part of it has a drawn square", () => {
  for (const { t, road, name } of rides) { assert.equal(t.clear.length, road.all * 4 + 4, name); assert.equal(t.kind.length, road.all + 1); for (let s = 0; s < road.all - 1; s++) { const a = road.at(s), b = road.at(s + 1); assert.ok(Math.hypot(a.x - b.x, a.z - b.z) < 1.4, `${name} ${s}`); if (s % 20 === 0) assert.ok(cells[`${Math.floor(a.x / city.cell)}_${Math.floor(a.z / city.cell)}`], `${name} ${s}`); } }
});

test("no tree, car, stall or lamp stands on the route", () => {
  const near = (x, z) => Math.min(...rides.map((r) => r.road.near(x, z)));
  each("t", (q, X, Z) => assert.ok(near(X(q[0]), Z(q[1])) > 0.9, "tree")); each("c", (q, X, Z) => assert.ok(near(X(q[0]), Z(q[1])) > 2.2, "car")); each("s", (q, X, Z) => assert.ok(near(X(q[0]), Z(q[1])) > 2.6, "cart")); each("m", (q, X, Z) => assert.ok(near(X(q[0]), Z(q[1])) > 1.9, "stall")); each("l", (q, X, Z) => assert.ok(near(X(q[0]), Z(q[1])) > 1, "lamp"));
});

test("it is really Amsterdam: houses, trees, boats, bikes, trams, stalls", () => {
  const n = {}; for (const c of Object.values(cells)) for (const k in c) n[k] = (n[k] ?? 0) + c[k].length; assert.ok(n.h > 10000 && n.t > 8000 && n.o > 1000 && n.b > 4000 && n.s > 200 && n.m > 100 && n.r > 300, JSON.stringify(n)); assert.ok(city.trams.length > 40 && city.canals.length > 8); assert.equal(city.rijks.length >= 4, true);
});

test("a phone only has to load a little at a time", () => { for (const f of readdirSync(DIR)) assert.ok(statSync(DIR + f).size < 300_000, f); assert.ok(existsSync(DIR + "map.webp")); });

test("the camera stops in front of walls, cars and trees", () => {
  assert.equal(room(0, 0, 0, 1, 6, [], []), 6); assert.ok(room(0, 0, 0, 1, 6, [[0, 4, 1]], []) < 3.1); const g = room(0, 0, 0, 1, 6, [], [[-3, 3, 3, 3]]); assert.ok(g < 2.2 && g > 1.8); assert.equal(room(0, 0, 0, -1, 6, [], [[-3, 3, 3, 3]]), 6);
});

test("places have their own name above the door, and the sources are named", () => { for (const id in NAMED) { assert.ok(known.has(id), id); assert.ok(wordOf(id) > 0); } assert.equal(wordOf("rijks"), -1); for (const x of ["City of Amsterdam", "creativecommons.org/licenses/by/4.0", "3dbag.nl", "openstreetmap.org/copyright"]) assert.ok(page.includes(x), x); });

test("the ride only stops at places I love, and every ride keeps enough of them", () => {
  const loved = new Set(LOVED.map((p) => p.id)); for (const { t, name } of rides) assert.ok(t.ids.filter((id) => loved.has(id)).length >= 4, name);
  assert.match(readFileSync("src/ride/ride.js", "utf8"), /!!PLACE\[id\]/);
});
