// The drawing kit: every drawing can be made, comes out the same each time, and the usual mistakes are caught.
import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { maker } from "./draw.mjs";
import { GROUND, STAND } from "./draw/kit.mjs";

const { scene, png } = await maker();
const posts = readdirSync("scripts/draw").filter((f) => f.endsWith(".mjs") && f !== "kit.mjs");
for (const f of posts) test(`the drawings in ${f} have nothing obviously wrong`, async () => {
  for (const [name, draw] of Object.entries((await import(`./draw/${f}`)).default)) {
    assert.match(name, /^[a-z0-9-]+$/); const a = scene(), b = scene(); draw(a); draw(b);
    assert.equal(a.svg(), b.svg(), `${name} comes out the same twice`); assert.deepEqual(a.problems(), [], name); assert.equal(a.at.length, 1, `${name}: a push without a pop`);
    assert.ok(png(a.svg(), 200).length > 1000, name); assert.doesNotMatch(a.svg(), /NaN|undefined/, name);
  }
});
test("words off the edge, over a face, over other words or too small are caught", () => {
  const s = scene(), { head } = s.man(540, GROUND, STAND); s.text("off the edge", 1050, 100); s.text("on his face", ...head); s.text("one", 200, 500); s.text("two", 205, 505); s.text("tiny", 200, 800, 20);
  const found = s.problems().join("\n"); for (const m of [/runs off/, /covers a face/, /on top of/, /too small/]) assert.match(found, m);
});
