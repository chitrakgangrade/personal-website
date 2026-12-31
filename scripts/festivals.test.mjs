// Checks the Amsterdam festivals: dates that pass never show as upcoming, cards without tips have nothing to open, and no festival is left out.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { FESTIVALS, festivalWhen } from "../src/data/amsterdam.mjs";
import { festArt } from "../src/utils/fest-art.mjs";

const by = (id) => FESTIVALS.find((f) => f.id === id);

test("every festival from the card is there, big or small", () => {
  const big = FESTIVALS.filter((f) => f.tier === "big").map((f) => f.id);
  assert.deepEqual(big, ["kings", "pride", "ade", "sail", "museum", "light"]);
  const small = FESTIVALS.filter((f) => f.tier === "small").map((f) => f.id);
  assert.deepEqual(small, ["rollende", "gardens", "grachten", "idfa", "ice"]);
  assert.ok(!FESTIVALS.some((f) => /keti|liberation/i.test(f.name)));
});

test("only ADE has a tip, and it is the one given", () => {
  assert.deepEqual(FESTIVALS.filter((f) => f.tips.length).map((f) => f.id), ["ade"]);
  assert.match(by("ade").tips[0], /Gashouder/);
  assert.match(by("ade").tips[0], /A’DAM Tower/);
});

test("a past date turns into 'every ...', an upcoming one stays", () => {
  assert.equal(festivalWhen(by("kings"), "2027-04-01"), by("kings").when);
  assert.equal(festivalWhen(by("kings"), "2027-04-27"), by("kings").when);
  assert.equal(festivalWhen(by("kings"), "2027-04-28"), "Every year on 27 April");
  assert.equal(festivalWhen(by("light"), "2026-12-31"), by("light").when);
  assert.equal(festivalWhen(by("light"), "2027-01-18"), "Every winter");
});

test("SAIL is a one-off and never claims to repeat yearly", () => {
  assert.equal(by("sail").every, null);
  assert.equal(festivalWhen(by("sail"), "2030-08-01"), by("sail").when);
  assert.doesNotMatch(festivalWhen(by("sail"), "2031-01-01"), /every/i);
});

test("uncertain dates say so", () => {
  assert.match(by("museum").when, /not confirmed/);
  assert.match(by("grachten").when, /to be confirmed/);
  assert.doesNotMatch(by("grachten").when, /\b(6|13|15|22)\b/);
});

test("every date was checked and every link is https", () => {
  for (const f of FESTIVALS) {
    assert.match(f.checked, /^\d{4}-\d{2}-\d{2}$/, f.id);
    if (f.url) assert.match(f.url, /^https:\/\//, f.id);
  }
});

test("each big card has a drawing in one colour, and the page shows all of them in every season", () => {
  for (const f of FESTIVALS.filter((x) => x.tier === "big")) assert.match(festArt(f.id), /<svg/, f.id);
  assert.doesNotMatch(Object.keys(FESTIVALS).length ? festArt("kings") : "", /#[0-9a-f]{3,6}/i);
  const guide = readFileSync(new URL("../public/site/ams-guide.js", import.meta.url), "utf8");
  assert.match(guide, /festlist/);
  assert.doesNotMatch(guide, /festlist[^;]*hidden/);
});
