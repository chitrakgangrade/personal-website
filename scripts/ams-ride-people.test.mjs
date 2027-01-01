// The ride: nobody is drawn through the bike, on any day. Rides every route from start to end with the real city and the real crowd,
// and measures the smallest gap to anybody (a person, a bike, a tram, a car) as they are drawn. Also the street sounds and the Dutch lines.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { RIDES } from "../src/data/amsterdam.mjs";

// A stand-in page, so the drawing code runs here without a browser. Every canvas call does nothing.
const quiet = () => new Proxy(function () {}, { get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : quiet()), apply: () => quiet() });
const canvas = () => ({ width: 0, height: 0, getContext: () => quiet(), style: {} });
globalThis.document = { createElement: canvas, body: { dataset: {} } };

const T = await import("three");
const { roadOf, life, stepAside, rectGap, HARD, SOFT } = await import("../src/ride/life.js");
const { makeTile } = await import("../src/ride/tiles.js");
const { SHOUTS, TOURISTS, BEDS, MOMENTS, VOICES, STOPS, onTheWay, nextVoice } = await import("../src/ride/street.js");

const DIR = "public/site/city/", json = (f) => JSON.parse(readFileSync(DIR + f, "utf8")), city = json("city.json");
const cells = {}; for (const f of city.files) Object.assign(cells, json(`${f}.json`));

// ---------- the numbers ----------
test("a person in the way is moved over, never into the rider", () => {
  const me = { x: 0, z: 0, a: 0 }, st = {};
  const [ox, oz, gap] = stepAside(st, me, [[0.1, 0.1, 0.3]], 0.016);
  assert.ok(gap >= HARD - 1e-6, `gap ${gap}`); assert.ok(Math.hypot(0.1 + ox, 0.1 + oz) >= HARD + 0.3 - 1e-6);
  // exactly on top of the rider is the worst case: still gets out
  const [, , g2] = stepAside({}, me, [[0, 0, 0.3]], 0.016); assert.ok(g2 >= HARD - 1e-6);
  // far away: left alone
  assert.deepEqual(stepAside({}, me, [[5, 0, 0.3]], 0.016).slice(0, 2), [0, 0]);
  // in the soft zone: moves a little at a time, and goes back when the bike has gone
  const s = {}; stepAside(s, me, [[1.6, 0, 0.3]], 0.016); assert.ok(s.ox > 0 && s.ox < SOFT); for (let i = 0; i < 200; i++) stepAside(s, { x: 50, z: 0, a: 0 }, [[1.6, 0, 0.3]], 0.016); assert.ok(Math.abs(s.ox) < 0.01);
});

test("a tram carriage is a rectangle", () => {
  assert.equal(rectGap(0, 0, 0, 0, 0), 0); assert.ok(Math.abs(rectGap(0, 5, 0, 0, 0) - 1.7) < 1e-9); assert.ok(Math.abs(rectGap(3, 0, 0, 0, 0) - 1.7) < 1e-9); assert.ok(Math.abs(rectGap(5, 0, 0, 0, Math.PI / 2) - 1.7) < 1e-9);
});

// ---------- every ride ----------
// The real squares around the route, built the way the page builds them, so café tables, queues and doorsteps are all there.
const near = (road) => (x, z) => road.near(x, z);
const ride = (d, wet) => {
  const news = {}, trip = json(`${d.ride}${wet ? "-rain" : ""}.json`), road = roadOf(trip), scene = new T.Scene(), world = life(city, scene), done = new Set(), tiles = [];
  world.ride(road); const tour = world.tour(trip.ends.slice(1).map((e) => e - 118), (w) => { news[w] = (news[w] ?? 0) + 1; }); const me = { s: 2, x: 0, z: 0, a: 0, draw: null }, cam = { position: { x: 0, z: 0 } };
  const tilesNear = (x, z) => { for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) { const a = Math.floor(x / city.cell) + i, b = Math.floor(z / city.cell) + j, k = `${a}_${b}`; if (!done.has(k) && cells[k]) { done.add(k); tiles.push(makeTile(cells[k], a, b, city.cell, near(road))); } } return tiles.filter((q) => Math.hypot(q.x - x, q.z - z) < 140); };
  world.seed(2); const dt = 0.2; let t = 0, min = 99, at = 0, worst = "", passed = 0, blocked = 0, steps = 0;
  for (let s = 2; s < road.all - 3; s += 5.4 * dt) {
    const p = road.at(s, 0.75), q = road.at(s); Object.assign(me, { s, x: p.x, z: p.z, a: q.a }); cam.position.x = p.x - Math.sin(q.a) * 5.9; cam.position.z = p.z - Math.cos(q.a) * 5.9;
    t += dt; world.step(dt, t, cam, me, wet ? "rain" : "sun", tilesNear(p.x, p.z)); const g = world.seen(); steps++;
    if (g.gap < min) { min = g.gap; at = s; } if (g.talk < 3) passed++; if (g.block < 8) blocked++;
  }
  return { min, at, steps, passed, blocked, name: `${d.ride}${wet ? " in the rain" : ""}`, km: road.all / 1000, news, tour: tour.length };
};

test("no ride passes through anybody, on any day, dry or wet", { timeout: 600000 }, () => {
  for (const d of RIDES) for (const wet of [false, true]) {
    const r = ride(d, wet);
    console.log(`${r.name}: ${r.km.toFixed(1)} km, ${r.steps} steps, closest gap ${r.min.toFixed(2)} m (at ${r.at.toFixed(0)}), ${r.passed} steps with somebody close, ${r.blocked} with somebody in the lane`);
    assert.ok(r.tour >= 2, `${r.name}: ${r.tour} groups of tourists`); assert.deepEqual([r.news.pose, r.news.shout, r.news.fright], [r.tour, r.tour, r.tour], `${r.name}: every group poses, is shouted at, and runs`);
    assert.ok(r.steps > 100, r.name); assert.ok(r.min >= HARD - 0.01, `${r.name}: ${r.min.toFixed(2)} m at ${r.at.toFixed(0)}`);
  }
});

// ---------- sound ----------
test("every sound is there, small enough for a phone, and says who made it", () => {
  const credits = readFileSync("public/site/ride-sounds/credits.txt", "utf8");
  for (const k of [...Object.keys(BEDS), ...Object.keys(MOMENTS), ...Object.keys(VOICES), ...Object.keys(SHOUTS), ...Object.keys(TOURISTS), "click"]) { const f = readFileSync(`public/site/ride-sounds/${k}.m4a`); assert.ok(f.length > 5000 && f.length < 260000, `${k}: ${f.length}`); assert.equal(f.subarray(4, 8).toString(), "ftyp", k); assert.ok(credits.includes(`${k}.m4a\n`), k); }
});

test("the words come in order, inside the recording, in two languages", () => {
  for (const [k, v] of Object.entries(VOICES)) { assert.ok(v.who && v.says.length, k); let last = -1; for (const [at, nl, en] of v.says) { assert.ok(at > last && at < v.secs, k); last = at; assert.ok(nl.length > 3 && en.length > 3 && nl !== en, k); } }
});

test("every stop sounds like something, every ride has somebody talking, and a stop has something new the second time", () => {
  for (const d of RIDES) { const ids = d.stops.map((x) => x[1]); for (const id of ids) { const q = STOPS[id]; assert.ok(q && BEDS[q.bed], id); if (q.moment) assert.ok(MOMENTS[q.moment], id); for (const v of q.says ?? []) assert.ok(VOICES[v], id); } assert.ok(ids.filter((id) => STOPS[id].says).length >= 2, d.ride); }
  const heard = new Set(), first = nextVoice("cuyp", heard); heard.add(first); const second = nextVoice("cuyp", heard); heard.add(second); assert.notEqual(first, second); assert.ok(nextVoice("cuyp", heard)); assert.equal(nextVoice("loman", heard), null);
  assert.deepEqual(onTheWay({ rail: 200, water: 200 }), []); assert.ok(onTheWay({ rail: 10 }).includes("trambell")); assert.ok(onTheWay({ water: 5 }).includes("gull"));
});

test("the sound button starts off, nothing is fetched before a tap, and it stops when you leave", () => {
  const page = readFileSync("src/pages/amsterdam/ride.astro", "utf8"), ride = readFileSync("src/ride/ride.js", "utf8"), sound = readFileSync("src/ride/sound.js", "utf8");
  assert.match(page, /id="soundbtn"[^>]*aria-pressed="false"/); assert.match(page, /id="say"/); assert.match(page, /credits\.txt/);
  assert.match(ride, /pagehide", \(\) => sound\.stop\(\)/); assert.match(ride, /document\.hidden\) sound\.stop\(\)/); assert.match(ride, /if \(!sound\.on\(\) \|\| held\) return/);
  assert.ok(!/speechSynthesis/.test(sound), "no computer voices");
});
