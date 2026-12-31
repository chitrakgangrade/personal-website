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
const { BEDS, EVENTS, mixFor, oddsFor, sounds } = await import("../src/ride/sound.js");
const { LINES, lineFor, partOfDay } = await import("../src/ride/lines.js");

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
  const trip = json(`${d.ride}${wet ? "-rain" : ""}.json`), road = roadOf(trip), scene = new T.Scene(), world = life(city, scene), done = new Set(), tiles = [];
  world.ride(road); const me = { s: 2, x: 0, z: 0, a: 0, draw: null }, cam = { position: { x: 0, z: 0 } };
  const tilesNear = (x, z) => { for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) { const a = Math.floor(x / city.cell) + i, b = Math.floor(z / city.cell) + j, k = `${a}_${b}`; if (!done.has(k) && cells[k]) { done.add(k); tiles.push(makeTile(cells[k], a, b, city.cell, near(road))); } } return tiles.filter((q) => Math.hypot(q.x - x, q.z - z) < 140); };
  world.seed(2); const dt = 0.2; let t = 0, min = 99, at = 0, worst = "", passed = 0, blocked = 0, steps = 0;
  for (let s = 2; s < road.all - 3; s += 5.4 * dt) {
    const p = road.at(s, 0.75), q = road.at(s); Object.assign(me, { s, x: p.x, z: p.z, a: q.a }); cam.position.x = p.x - Math.sin(q.a) * 5.9; cam.position.z = p.z - Math.cos(q.a) * 5.9;
    t += dt; world.step(dt, t, cam, me, wet ? "rain" : "sun", tilesNear(p.x, p.z)); const g = world.seen(); steps++;
    if (g.gap < min) { min = g.gap; at = s; } if (g.talk < 3) passed++; if (g.block < 8) blocked++;
  }
  return { min, at, steps, passed, blocked, name: `${d.ride}${wet ? " in the rain" : ""}`, km: road.all / 1000 };
};

test("no ride passes through anybody, on any day, dry or wet", { timeout: 600000 }, () => {
  for (const d of RIDES) for (const wet of [false, true]) {
    const r = ride(d, wet);
    console.log(`${r.name}: ${r.km.toFixed(1)} km, ${r.steps} steps, closest gap ${r.min.toFixed(2)} m (at ${r.at.toFixed(0)}), ${r.passed} steps with somebody close, ${r.blocked} with somebody in the lane`);
    assert.ok(r.steps > 100, r.name); assert.ok(r.min >= HARD - 0.01, `${r.name}: ${r.min.toFixed(2)} m at ${r.at.toFixed(0)}`);
  }
});

// ---------- sound ----------
test("every street sound is made, quiet enough, and nothing clicks where a loop starts again", () => {
  globalThis.AMS_BELL = { samples: (rate) => new Float32Array(rate / 4).fill(0.3) };
  for (const k of [...BEDS, ...EVENTS]) { const a = sounds[k](); assert.ok(a.length > 5000, k); let p = 0; for (const v of a) { assert.ok(Number.isFinite(v), k); p = Math.max(p, Math.abs(v)); } assert.ok(p > 0.05 && p <= 0.81, `${k} peak ${p}`); }
  // where the loop starts again, the step is no bigger than any other step in the sound (noise is jumpy by nature, a click is much worse)
  for (const k of BEDS) { const a = sounds[k](); let sum = 0, big = 0; for (let i = 1; i < a.length; i++) { const d = Math.abs(a[i] - a[i - 1]); sum += d; big = Math.max(big, d); } const jump = Math.abs(a[0] - a[a.length - 1]); assert.ok(jump <= big * 1.01, `${k} loop jump ${jump} against the biggest step ${big}`); }
  delete globalThis.AMS_BELL; assert.equal(sounds.bell().length, 0, "no bell without the bell file: it is skipped, not broken");
});

test("the street changes with the place: water by a canal, rain in the rain, gulls not in the rain", () => {
  assert.ok(mixFor({ water: 3 }).water > 0.7); assert.equal(mixFor({ water: 60 }).water, 0); assert.ok(mixFor({ sky: "rain" }).rain > 0); assert.equal(mixFor({ sky: "sun" }).rain, 0); assert.ok(mixFor({ seats: 3 }).chatter > mixFor({ seats: 0 }).chatter);
  assert.equal(oddsFor({ sky: "rain", water: 3 }).gull, 0); assert.equal(oddsFor({ sky: "snow", water: 3 }).gull, 0); assert.ok(oddsFor({ sky: "sun", water: 3 }).gull > oddsFor({ sky: "sun", water: 90 }).gull);
  assert.equal(oddsFor({ rail: 200 }).tram, 0); assert.ok(oddsFor({ rail: 20 }).tram > 0);
});

test("the Dutch lines each come with their English, and the right kind is chosen", () => {
  for (const [k, list] of Object.entries(LINES)) for (const [nl, en] of list) { assert.ok(nl.length > 2 && en.length > 2, k); assert.notEqual(nl, en); }
  assert.deepEqual(lineFor({ warn: true }, () => 0), ["Pas op!", "Watch out!"]);
  for (let i = 0; i < 20; i++) { const r = () => i / 20; assert.ok(LINES.warn.some((l) => l[0] === lineFor({ warn: true }, r)[0])); assert.ok(!LINES.warn.some((l) => l[0] === lineFor({ sky: "sun", label: "Morning" }, r)[0])); }
  assert.equal(partOfDay("After dark"), "night"); assert.equal(partOfDay("Early evening"), "evening"); assert.equal(partOfDay("Lunch on the grass"), "afternoon"); assert.equal(partOfDay("Morning"), "morning");
  // a greeting in the morning is never "good evening"
  for (let i = 0; i < 50; i++) assert.ok(!/avond|middag/.test(lineFor({ label: "Morning", sky: "sun" }, () => i / 50)[0]));
  // every line the ride can say is listed in the page's sources, and the page says plainly that nobody has checked them
  assert.ok(readFileSync("src/ride/lines.js", "utf8").includes("Nobody who speaks Dutch has checked"));
});

test("the sound button is on the page, starts off, and the ride asks for a tap before any sound", () => {
  const page = readFileSync("src/pages/amsterdam/ride.astro", "utf8"), ride = readFileSync("src/ride/ride.js", "utf8"), sound = readFileSync("src/ride/sound.js", "utf8");
  assert.match(page, /id="soundbtn"[^>]*aria-pressed="false"/); assert.match(page, /id="say"/);
  assert.match(ride, /pagehide", \(\) => sound\.stop\(\)/); assert.match(ride, /document\.hidden\) sound\.stop\(\)/);
  assert.ok(!/\bfetch\(|new Audio\("http|src="http/.test(sound), "no downloads: every sound is made in the page");
  assert.match(ride, /if \(!sound\.on\(\) \|\| held\) return/);
});
