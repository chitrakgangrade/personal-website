// The race: it can be played, it can't be ignored, it gets harder, and somebody who keeps trying gets there.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { PLANS, PLACES } from "../src/data/amsterdam.mjs";

const read = (f) => readFileSync(f, "utf8"), G = vm.runInNewContext(`${read("public/site/amsterdam.js")}\n${read("public/site/ams-scenes.js")}\n${read("public/site/ams-street.js")}\n${read("public/site/ams-game.js")}\n;({ ...AMS_GAME, marks: AMS_STREET.marks })`, { console });
const dice = (seed) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const place = Object.fromEntries(PLACES.map((p) => [p.id, p])), days = PLANS.at(-1).days.filter((d) => d.ride).map((d) => d.stops.filter(([, , only]) => only !== "rain").map(([when, id]) => ({ ...place[id], when })));
// A player who sees everything, reacts `late` seconds after they should, and is that much off each time. After a crash they go on from the last stop.
const play = (seed, late = 0, wobble = 0, level = 0, tries = 200) => {
  const r = dice(seed), g = G.start(dice(seed + 99), G.lay(days[level]), level); let done = new Set(), t = 0, plan = [], first = null, waffles = 0;
  while (!g.won && t < 1500) {
    if (g.over) { first ??= g.over; if (g.crashes >= tries) break; G.again(g); done = new Set(); plan = []; }
    for (const o of g.things) { const k = G.THINGS[o.kind], secs = (o.x - g.x) / g.speed; if (done.has(o.id) || o.kind === "gull" || secs < 0) continue;
      const lead = k.people ? 0.62 : (o.half + 1) / g.speed + (o.kind === "gap" ? 0.06 : 0.24);
      if (secs < lead) { done.add(o.id); if (k.people && o.gone) continue; plan.push([t + late + (r() - 0.5) * wobble, k.people ? "ring" : "hop"]); } }
    const now = {}; for (let i = plan.length - 1; i >= 0; i--) if (plan[i][0] <= t) { now[plan[i][1]] = true; plan.splice(i, 1); }
    const had = g.waffle; G.step(g, 1 / 60, now); if (!had && g.waffle) waffles++; t += 1 / 60;
  }
  return { won: g.won, crashes: g.crashes, at: g.at, first, t, waffles };
};
const middle = (l) => [...l].sort((a, b) => a - b)[Math.floor(l.length / 2)];

test("doing nothing ends at the first bollard, and says why", () => { const p = play(1, 999, 0, 0, 1); assert.equal(p.first, "bollard"); assert.equal(p.at, -1); for (const k of Object.keys(G.THINGS)) assert.ok(G.SAID[k].length > 10, k); });

test("everybody who keeps trying reaches the last stop, a careful player with fewer crashes, and later days are harder", () => {
  const runs = [0, 1, 2].map((level) => [[0, 0.05], [0.02, 0.2]].map(([late, wobble]) => Array.from({ length: 40 }, (_, i) => play(i * 7 + 3, late, wobble, level))));
  for (const [level, [good, ok]] of runs.entries()) { const n = (l) => l.reduce((s, p) => s + p.crashes, 0) / l.length; console.log(`day ${level + 1}: careful ${n(good).toFixed(1)} crashes, sloppy ${n(ok).toFixed(1)}, ${middle(good.map((p) => p.t)).toFixed(0)} to ${middle(ok.map((p) => p.t)).toFixed(0)} s, no crash at all: ${good.filter((p) => !p.crashes).length} of 40`); assert.ok([...good, ...ok].every((p) => p.won)); assert.ok(n(good) < n(ok)); assert.ok(n(good) < 6 && n(ok) < 25); }
  assert.ok(runs[0][0].some((p) => p.crashes === 0), "a day without a crash is possible"); assert.ok(runs.flat(2).some((p) => p.waffles > 0), "stroopwafels can be caught");
});

test("a stroopwafel forgives one crash, and after a crash you go on from the last stop", () => {
  const g = G.start(() => 0.5, G.lay(days[0])); g.next = 9999; g.waffle = true; g.things = [{ id: 1, kind: "bollard", x: 4, half: 0.6, gone: 0 }]; for (let i = 0; i < 30; i++) G.step(g, 1 / 60); assert.equal(g.over, null); assert.equal(g.waffle, false); assert.equal(g.crashes, 0);
  g.at = 2; g.over = "goose"; G.again(g); assert.equal(g.over, null); assert.ok(Math.abs(g.x - g.route.stops[2].x) < 30); assert.equal(g.things.length, 0);
});

test("it gets faster all the way", () => { let v = 0; for (let m = 0; m < 3000; m += 50) { const s = G.speedAt(m); assert.ok(s > v); v = s; } });

test("the bell moves people, not bollards, and needs a moment before it rings again", () => {
  const g = G.start(() => 0.5); g.things = [{ id: 1, kind: "tourist", x: 20, half: 1.2, gone: 0 }, { id: 2, kind: "bollard", x: 30, half: 0.6, gone: 0 }]; g.next = 999;
  G.step(g, 0.01, { ring: true }); assert.ok(g.things[0].gone > 0); assert.equal(g.things[1].gone, 0); const rang = g.rang; G.step(g, 0.01, { ring: true }); assert.equal(g.rang, rang);
});

test("it draws at any size, day and night, and after a crash", () => {
  const c = { fillRect() {}, beginPath() {}, fill() {}, rect() {}, clip() {}, fillText() {}, measureText: () => ({ width: 60 }), save() {}, restore() {}, translate() {}, rotate(a) { assert.ok(Number.isFinite(a)); }, arc(x, y, r) { assert.ok([x, y, r].every(Number.isFinite) && r >= 0); } };
  for (const [w, h] of [[375, 700], [1280, 800], [800, 340]]) for (const x of [0, 900, 1500, 2100]) for (const over of [null, "gap", "goose"]) { const g = G.start(dice(5), G.lay(days[x % 3])); g.x = x; g.waffle = true; g.next = x + 20; G.step(g, 0.01); g.over = over; for (const k of Object.keys(G.THINGS)) g.things.push({ id: 90, kind: k, x: x + 20, half: 2, gone: 0 }); G.draw(c, w, h, g, 1.3, over ? 0.5 : 0, { season: "autumn", wet: x > 900 }); }
});
