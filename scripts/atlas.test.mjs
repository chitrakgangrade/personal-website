// Checks the travel atlas data in public/site/me.js: the country count, no future years, no private words.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const src = readFileSync(new URL("../public/site/me.js", import.meta.url), "utf8");
const { ATLAS, ATLAS_YEARS, DIVES } = vm.runInNewContext(src + "\n;({ ATLAS, ATLAS_YEARS, DIVES })", {});

test("the atlas has 34 countries, the same number as the stats page", () => {
  assert.equal(ATLAS.length, 34);
  assert.equal(new Set(ATLAS.map((a) => a[0])).size, 34);
});

test("India and the Netherlands are home, with no trip count", () => {
  const home = ATLAS.filter((a) => a[1] === "Home").map((a) => a[0]);
  assert.equal(home.sort().join(","), "India,Netherlands");
  assert.ok(ATLAS.filter((a) => a[1] === "Home").every((a) => a[2] === 0));
});

test("no trip is dated after the current year, and first is never after last", () => {
  const now = new Date().getUTCFullYear();
  for (const a of ATLAS) {
    if (a[3] === null) continue;
    assert.ok(a[4] <= now && a[3] <= a[4], a[0]);
  }
  assert.ok(ATLAS_YEARS[1] <= now);
});

test("the three countries I keep going back to have the trip counts I gave", () => {
  const trips = Object.fromEntries(ATLAS.map((a) => [a[0], a[2]]));
  assert.equal(trips.Italy, 9);
  assert.equal(trips["United Kingdom"], 9);
  assert.equal(trips.Spain, 8);
});

test("the atlas and the dive list hold no private words", () => {
  const text = JSON.stringify([ATLAS, DIVES]).toLowerCase();
  for (const w of ["knee", "alpi", "passport", "@"]) assert.ok(!text.includes(w), w);
});

test("the tab is called Travel, and the old addresses still open it", () => {
  const { ME } = vm.runInNewContext(src + "\n;({ ME })", {});
  assert.equal(ME.walk.name, "Travel");
  assert.equal(ME.walk.slug, "travel");
  const page = readFileSync(new URL("../src/hours/hours.html", import.meta.url), "utf8");
  assert.ok(page.includes("walking|travelling"));
  assert.ok(/travel: "walk", travelling: "walk", walking: "walk"/.test(page));
});

test("at 'all of it' the slider counts every stamp, undated ones too", () => {
  const page = readFileSync(new URL("../src/hours/hours.html", import.meta.url), "utf8");
  assert.ok(page.includes("const known = (a) => year > ATLAS_YEARS[1] ||"));
});

test("the dive list is one row per country and has no total", () => {
  assert.equal(DIVES[2].length, 5);
  assert.ok(!/\d+ dives/.test(JSON.stringify(DIVES)));
});
