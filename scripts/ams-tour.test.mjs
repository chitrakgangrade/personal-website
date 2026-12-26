// Explore: the real city along each route is there, every day can be ridden to the end, and the bike stays on the real road.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import vm from "node:vm";
import { PLANS, PLACES } from "../src/data/amsterdam.mjs";

const read = (f) => readFileSync(f, "utf8"), box = { console, TextDecoder, Math, matchMedia: () => ({}) }, { C, T, street } = vm.runInNewContext(["amsterdam", "ams-scenes", "ams-street", "ams-game", "ams-city", "ams-tour"].map((f) => read(`public/site/${f}.js`)).join("\n") + ";({ C: AMS_CITY, T: AMS_TOUR, street: AMS_STREET })", box);
const days = PLANS.at(-1).days.filter((d) => d.ride), known = new Set(PLACES.map((p) => p.id)), city = {};
const load = (name) => (city[name] ??= C.parse(new Uint8Array(gunzipSync(readFileSync(`public/site/city/${name}.bin`)))));
const stops = (d, wet) => d.stops.filter(([, , only]) => !only || (only === "rain") === wet).map((s) => s[1]);

test("the city of every day is small enough to load on a phone, and full enough to look like one", () => {
  for (const d of days) { const D = load(d.ride); assert.ok(statSync(`public/site/city/${d.ride}.bin`).size < 480_000, d.ride); assert.ok(D.bn.length > 3000 && D.tx.length > 800 && D.gi.length > 9000 && D.boats.length > 100, d.ride); for (const id of Object.keys(D.places)) assert.ok(known.has(id) || id === "centraal", id); }
});

test("there is a real road for every leg, dry or wet, and the ride reaches every stop and ends", () => {
  for (const d of days) for (const wet of [false, true]) {
    const D = load(d.ride), ids = stops(d, wet), P = T.plan(D, ids), r = T.begin(P), seen = [0]; let t = 0, cuts = 0;
    for (const [i, id] of ids.entries()) { const [x, y] = D.places[id], p = P.road.at(P.ends[i]); assert.ok(Math.hypot(p[0] - x, p[1] - y) < 90, `${id}: ${Math.hypot(p[0] - x, p[1] - y).toFixed(0)} m from the road`); if (i) assert.ok(P.ends[i] > P.ends[i - 1] + 50, id); }
    while (!r.over && t < 900) { const was = r.i, s = r.s; T.ride(r, 1 / 30); t += 1 / 30; cuts += r.cut; if (!r.cut) assert.ok(r.s >= s && r.s - s < 0.6); if (r.i !== was) seen.push(r.i); }
    assert.ok(r.over); assert.deepEqual(seen, ids.map((_, i) => i)); assert.ok(t > 60 && t < 330, `${d.ride}: ${t.toFixed(0)} s`); console.log(`${d.ride}${wet ? " in the rain" : ""}: ${ids.length} stops, ${(P.road.all / 1000).toFixed(1)} km, ${t.toFixed(0)} s, ${P.signs.length} places along the road, ${cuts} skips`);
  }
});

test("the road is smooth, and never strays from the real one", () => {
  for (const d of days) { const D = load(d.ride); for (const [k, l] of Object.entries(D.legs)) { const p = C.path(l); let real = 0; for (let i = 2; i < l.length; i += 2) real += Math.hypot(l[i] - l[i - 2], l[i + 1] - l[i - 1]); assert.ok(Math.abs(p.all - real) / real < 0.12, k); for (let s = 0; s < p.all; s += 40) { const [x, y] = p.at(s); let best = 1e9; for (let i = 2; i < l.length; i += 2) { const ax = l[i - 2], ay = l[i - 1], dx = l[i] - ax, dy = l[i + 1] - ay, u = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))); best = Math.min(best, Math.hypot(ax + dx * u - x, ay + dy * u - y)); } assert.ok(best < 4, `${k} at ${s}: ${best}`); } } }
});

test("nothing is built across the route: the bike never rides into a wall", () => {
  for (const d of days) { const D = load(d.ride), roads = Object.values(D.legs).map(C.path), grid = new Map(); let o = 0;
    for (let p = 0; p < D.bn.length; o += D.bn[p++]) { if (D.bm[D.bn.length + p] & 1) continue; const xs = D.bx.subarray(o, o + D.bn[p]), ys = D.by.subarray(o, o + D.bn[p]); for (let gx = Math.floor(Math.min(...xs) / 20); gx <= Math.max(...xs) / 20; gx++) for (let gy = Math.floor(Math.min(...ys) / 20); gy <= Math.max(...ys) / 20; gy++) { const k = `${gx} ${gy}`; grid.has(k) ? grid.get(k).push([xs, ys]) : grid.set(k, [[xs, ys]]); } }
    let hit = 0, all = 0; for (const r of roads) for (let s = 0; s < r.all; s += 3) { const [x, y] = r.at(s); all++; if ((grid.get(`${Math.floor(x / 20)} ${Math.floor(y / 20)}`) ?? []).some(([xs, ys]) => { let inside = false; for (let i = 0, j = xs.length - 1; i < xs.length; j = i++) if (ys[i] > y !== ys[j] > y && x < (xs[j] - xs[i]) * (y - ys[i]) / (ys[j] - ys[i]) + xs[i]) inside = !inside; return inside; })) hit++; }
    assert.ok(hit / all < 0.002, `${d.ride}: ${hit} of ${all}`); }
});

test("the city becomes triangles without a hole in the numbers", () => {
  const D = load("east"), m = C.build(D); assert.ok(m.n > 50000 && m.idx.length % 3 === 0); let top = 0; for (const i of m.idx) if (i > top) top = i; assert.ok(top < m.n); const q = C.dots(D, "winter", Object.values(D.legs).map(C.path), null); assert.equal(q.col.length, q.n * 4); assert.ok(q.at.every(Number.isFinite));
});

test("the page thanks the people who made the map", () => { const page = read("src/pages/amsterdam.astro"); assert.match(page, /3dbag\.nl/); assert.match(page, /CC BY 4\.0/); assert.match(page, /openstreetmap\.org\/copyright/); assert.match(page, /City of Amsterdam/); });
