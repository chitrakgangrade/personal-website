// Checks the sleep figures on the stats page: lengths match, counts are sane, and the headline adds up.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const life = JSON.parse(readFileSync(new URL("../src/data/life.json", import.meta.url), "utf8"));
const S = life.years["2026"].sleep;
const sum = (a) => a.reduce((s, x) => s + x, 0);

test("sleep has one entry for each of the 12 months", () => {
  for (const k of ["avg", "nights", "sevenPlus"]) assert.equal(S[k].length, 12);
});

test("nights of 7+ hours never exceed nights recorded, and averages are plausible", () => {
  S.nights.forEach((n, i) => {
    assert.ok(S.sevenPlus[i] <= n, `month ${i}`);
    assert.ok(S.avg[i] > 4 && S.avg[i] < 10, `month ${i} average ${S.avg[i]}`);
  });
});

test("headline matches the monthly figures (one doubtful January night left out)", () => {
  assert.equal(sum(S.nights), 273);
  assert.equal(sum(S.sevenPlus), 162);
  const avg = S.avg.reduce((s, a, i) => s + a * S.nights[i], 0) / sum(S.nights);
  assert.equal(avg.toFixed(2), "7.18");
});

test("the stats page shows the sleeping section with its gap note", () => {
  const page = readFileSync(new URL("../src/pages/stats.astro", import.meta.url), "utf8");
  assert.match(page, /id="sleeping"/);
  assert.match(page, /not counted as zero/);
});
