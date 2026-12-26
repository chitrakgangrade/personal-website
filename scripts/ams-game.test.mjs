// The bike game: it can be played, it can't be ignored, it gets harder, and nobody goes on for ever.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const read = (f) => readFileSync(f, "utf8"), G = vm.runInNewContext(`${read("public/site/amsterdam.js")}\n${read("public/site/ams-game.js")}\n;AMS_GAME`, { console });
const dice = (seed) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
// A player who sees everything, reacts `late` seconds after they should, and is that much off each time.
const play = (seed, late = 0, wobble = 0) => {
  const r = dice(seed), g = G.start(dice(seed + 99)), done = new Set(); let t = 0; const plan = [];
  while (!g.over && t < 400) {
    for (const o of g.things) { const k = G.THINGS[o.kind], secs = (o.x - g.x) / g.speed; if (done.has(o.id) || o.kind === "gull" || secs < 0) continue;
      const lead = k.people ? 0.62 : (o.half + 1) / g.speed + (o.kind === "gap" ? 0.06 : 0.24);
      if (secs < lead) { done.add(o.id); if (k.people && o.gone) continue; plan.push([t + late + (r() - 0.5) * wobble, k.people ? "ring" : "hop"]); } }
    const now = {}; for (let i = plan.length - 1; i >= 0; i--) if (plan[i][0] <= t) { now[plan[i][1]] = true; plan.splice(i, 1); }
    G.step(g, 1 / 60, now); t += 1 / 60;
  }
  return { m: G.metres(g), over: g.over, t };
};
const middle = (l) => [...l].sort((a, b) => a - b)[Math.floor(l.length / 2)];

test("doing nothing ends at the first bollard, and says why", () => { const p = play(1, 999); assert.equal(p.over, "bollard"); assert.ok(p.m < 25); for (const k of Object.keys(G.THINGS)) assert.ok(G.SAID[k].length > 10, k); });

test("a careful player gets somewhere, a sloppy one gets less far, and nobody gets for ever", () => {
  const good = Array.from({ length: 60 }, (_, i) => play(i * 7 + 3, 0, 0.05)), ok = Array.from({ length: 60 }, (_, i) => play(i * 7 + 3, 0.02, 0.2));
  const a = middle(good.map((p) => p.m)), b = middle(ok.map((p) => p.m)); console.log(`careful ${a} m, sloppy ${b} m, best ${Math.max(...good.map((p) => p.m))} m, careful lasts ${middle(good.map((p) => p.t)).toFixed(0)} s`, JSON.stringify([...good, ...ok].reduce((c, p) => ({ ...c, [p.over]: (c[p.over] ?? 0) + 1 }), {})));
  assert.ok(a > 250, `careful: ${a}`); assert.ok(b < a && b > 40, `sloppy: ${b}`); assert.ok([...good, ...ok].every((p) => p.over && p.m < 4000));
});

test("it gets faster all the way", () => { let v = 0; for (let m = 0; m < 3000; m += 50) { const s = G.speedAt(m); assert.ok(s > v); v = s; } });

test("the bell moves people, not bollards, and needs a moment before it rings again", () => {
  const g = G.start(() => 0.5); g.things = [{ id: 1, kind: "tourist", x: 20, half: 1.2, gone: 0 }, { id: 2, kind: "bollard", x: 30, half: 0.6, gone: 0 }]; g.next = 999;
  G.step(g, 0.01, { ring: true }); assert.ok(g.things[0].gone > 0); assert.equal(g.things[1].gone, 0); const rang = g.rang; G.step(g, 0.01, { ring: true }); assert.equal(g.rang, rang);
});

test("it draws at any size, day and night, and after a crash", () => {
  const c = { fillRect() {}, beginPath() {}, fill() {}, save() {}, restore() {}, translate() {}, rotate(a) { assert.ok(Number.isFinite(a)); }, arc(x, y, r) { assert.ok([x, y, r].every(Number.isFinite) && r >= 0); } };
  for (const [w, h] of [[375, 700], [1280, 800], [800, 340]]) for (const x of [0, 900, 1500, 2100]) for (const over of [null, "gap", "goose"]) { const g = G.start(dice(5)); g.x = x; g.next = x + 20; G.step(g, 0.01); g.over = over; G.draw(c, w, h, g, 1.3, over ? 0.5 : 0); }
});
