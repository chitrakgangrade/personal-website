// The test street in the Amsterdam guide: the road is whole, the photos are there, and the camera never stands inside a car, a tree or a house.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import { roadOf, room } from "../src/street/life.js";

const D = JSON.parse(readFileSync("public/site/street/prinsengracht.json", "utf8")), road = roadOf(D), page = readFileSync("src/pages/amsterdam/street.astro", "utf8");

test("the road is in one piece, and not blocked", () => { assert.ok(road.all > 400); for (let s = 0; s < road.all; s++) { const a = road.at(s), b = road.at(s + 1); assert.ok(Math.hypot(a.x - b.x, a.z - b.z) < 1.3, s); for (const [x, z] of D.trees) assert.ok(Math.hypot(a.x - x, a.z - z) > 0.9, `tree at ${s}`); for (const [x, z] of D.cars) assert.ok(Math.hypot(a.x - x, a.z - z) > 1.9, `car at ${s}`); } });

test("there is a photo for every few metres, and none is too heavy", () => { D.shots.forEach((q, i) => { const f = `public/site/street/${String(i).padStart(2, "0")}.webp`; assert.ok(existsSync(f), f); assert.ok(statSync(f).size < 420_000, f); if (i) assert.ok(q[1] > D.shots[i - 1][1] && q[1] - D.shots[i - 1][1] < 16, `gap before ${i}`); }); });

test("wherever you look, the camera has a free spot", () => {
  const walls = D.houses.flatMap((h) => h.w), things = [...D.cars.map(([x, z]) => [x, z, 2.7]), ...D.trees.map(([x, z]) => [x, z, 0.8])];
  for (let s = 5; s < road.all - 5; s += 7) for (let a = 0; a < 6.28; a += 0.4) { const p = road.at(s, 0.75), dx = Math.sin(a), dz = Math.cos(a), g = room(p.x, p.z, dx, dz, 6.6, things, walls); assert.ok(g >= 0.9 && g <= 6.6); for (const [ax, az, bx, bz] of walls) { const k = dx * (bz - az) - dz * (bx - ax); if (Math.abs(k) < 1e-6) continue; const t = ((ax - p.x) * (bz - az) - (az - p.z) * (bx - ax)) / k, u = ((ax - p.x) * dz - (az - p.z) * dx) / k; assert.ok(!(t > 0 && t < g - 0.05 && u > 0 && u < 1), `behind a wall at ${s}`); } }
});

test("the sources are named, and the page stays out of search engines", () => { for (const x of ["City of Amsterdam", "creativecommons.org/licenses/by/4.0", "3dbag.nl", "openstreetmap.org/copyright", "noindex"]) assert.ok(page.includes(x), x); });
