// The Working page is a list, and each product on it has a page of its own. This checks that every entry is complete and that nothing private got in.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const all = vm.runInNewContext(readFileSync("public/site/me.js", "utf8") + "\n;({ WORKS, PHASES, ME, TRY, CASES, VERDICTS, BOOKED, GREW, EDGES, FEES, DEADLINES, PRICES })", {});
const { WORKS, PHASES, CASES, VERDICTS, BOOKED, GREW, EDGES, FEES, DEADLINES, PRICES } = all;
const shows = readFileSync("public/site/works.js", "utf8");

test("every product has its words, kept short", () => {
  assert.equal(new Set(WORKS.map((w) => w.slug)).size, WORKS.length);
  for (const w of WORKS) {
    assert.match(w.slug, /^[a-z0-9-]+$/); assert.ok(PHASES[w.state], `${w.slug} ${w.state}`); assert.match(w.since, /^20\d\d( to (20\d\d|now))?$/);
    assert.ok(w.line.length <= 80, `${w.slug}: the line is too long for the list`); if (w.to) { assert.match(w.to, /^[a-z]+\/$/); continue; }
    for (const k of ["name", "place", "line", "what", "mine"]) assert.ok(w[k]?.length, `${w.slug} ${k}`);
    if (w.show) assert.match(shows, new RegExp(`\\b${w.show}\\(\\) \\{`), `${w.slug} has something to press`);
    const long = [...w.what, w.after, w.mine, w.hard, w.stake].join(" ").split(" ").length; assert.ok(long <= (w.state === "now" ? 300 : 215), `${w.slug}: ${long} words`);
    if (w.go) assert.match(w.go[1], /^https:\/\//);
  }
});
test("the three steps link to pages that exist", () => { for (const [, , slug] of GREW) assert.ok(WORKS.some((w) => w.slug === slug && !w.to), slug); });
test("every group has something in it", () => { for (const s of Object.keys(PHASES)) assert.ok(WORKS.some((w) => w.state === s), s); });
test("the quiz has an answer and a line for every case", () => { assert.equal(CASES.length, 5); assert.equal(VERDICTS.length, 6); for (const c of CASES) { assert.equal(c.length, 6); assert.ok(c[1][c[2]], c[0]); } });
test("every country answers every row", () => { for (const [c, facts] of Object.entries(BOOKED.in)) assert.equal(facts.length, BOOKED.rows.length, c); });
test("the sums are right", () => {
  const got = (n, k) => EDGES[n].back.find(([f]) => f === k)[1], sum = (n) => EDGES[n].back.slice(1).reduce((a, [, v]) => a + parseInt(v), 0);
  assert.equal(+got(0, "tax_amount"), Math.round(10000 - 10000 / 1.23)); // Ireland, tax in the price
  assert.equal(1000 + sum(2), +got(2, "amount_total")); assert.equal(1000 + sum(5), +got(5, "amount_total")); assert.equal(1000 + +got(4, "tax_amount"), +got(4, "amount_total"));
  assert.equal(-(500 + 50 + 1000 + 100), +EDGES[6].send.find(([f]) => f === "flat_amount")[1]);
  assert.deepEqual(EDGES[7].send.map(String), EDGES[0].send.map(String)); // the point of the last one
  assert.equal(FEES.share * 100, FEES.fee); assert.ok(FEES.sales.includes(100));
  const after = (days) => new Date(Date.UTC(2026, 2, 10 + days)).toLocaleDateString("en-GB", { day: "numeric", month: "long", timeZone: "UTC" });
  assert.deepEqual([...DEADLINES[1].slice(0, 3).map((s) => s[1])], [after(0), after(30), after(60)]);
  // Dollars on 18 December 2026, turned into euros at the rate the Dutch price gives: 1,119 euros was 1,199 dollars.
  const usd = { Amsterdam: 1199, Tokyo: 989, Shanghai: 1013, "New York": 929, Dubai: 1034, Delhi: 1081, "São Paulo": 1449, Istanbul: 1946 };
  for (const [city, price] of PRICES[1]) assert.equal(price, Math.round(usd[city] * 1119 / 1199), city);
});
test("no customers, revenue or internal figures", () => { assert.doesNotMatch(JSON.stringify([all.WORKS, PHASES, all.ME.work, BOOKED, all.GREW, EDGES, CASES]) + shows, /openai|duolingo|roblox|substack|suryansh|\bARR\b|revenue|vendor names|recruit|deprioriti|\bdropped\b|shelved|coach/i); });
