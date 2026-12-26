// The Working page is a list, and each product on it has a page of its own. This checks that every entry is complete and that nothing private got in.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const all = vm.runInNewContext(readFileSync("public/site/me.js", "utf8") + "\n;({ WORKS, PHASES, ME, TRY, CASES, VERDICTS, BOOKED, GREW, EDGES, FEES, TILES, ORDER, NONE, PRICES, TRIP, LITE })", {});
const { WORKS, PHASES, CASES, VERDICTS, BOOKED, GREW, EDGES, FEES, TILES, ORDER, NONE, PRICES, TRIP, LITE } = all;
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
test("every arrow goes from somebody to somebody else", () => { for (const [c, { say, rows }] of Object.entries(BOOKED.in)) { assert.ok(say); assert.ok(rows.length <= 8, c); for (const [what, a, b] of rows) assert.ok(what.length <= 26 && a !== b && BOOKED.lanes[a] && BOOKED.lanes[b], `${c} ${what}`); } });
test("the map has every state once, and each one either has a sales tax or doesn't", () => {
  assert.equal(TILES.length, 51); assert.equal(new Set(TILES.map(([, x, y]) => `${x},${y}`)).size, 51); assert.equal(ORDER.length, 46);
  assert.deepEqual([...ORDER, ...NONE].sort(), [...TILES.map(([t]) => t)].sort());
});
test("the shopping trip and the phones are complete", () => {
  for (const [name, did, shown] of TRIP) assert.ok(name && did && (shown.prices || (shown.head && (shown.rows ?? shown.path).length === 3)), name);
  assert.equal(LITE.visits.length, LITE.plain.length); for (const [name, steps, end] of LITE.visits) { assert.ok(end); assert.equal(steps.at(-1)[1], 4, name); for (const [, , t] of steps) assert.ok(LITE.tricks[t], name); }
});
test("the sums are right", () => {
  const got = (n, k) => EDGES[n].back.find(([f]) => f === k)[1], sum = (n) => EDGES[n].back.slice(1).reduce((a, [, v]) => a + parseInt(v), 0);
  assert.equal(+got(0, "tax_amount"), Math.round(10000 - 10000 / 1.23)); // Ireland, tax in the price
  assert.equal(1000 + sum(2), +got(2, "amount_total")); assert.equal(1000 + sum(5), +got(5, "amount_total")); assert.equal(1000 + +got(4, "tax_amount"), +got(4, "amount_total"));
  assert.equal(-(500 + 50 + 1000 + 100), +EDGES[6].send.find(([f]) => f === "flat_amount")[1]);
  assert.deepEqual(EDGES[7].send.map(String), EDGES[0].send.map(String)); // the point of the last one
  assert.equal(FEES.share * FEES.sales[0], FEES.fee); // the smallest sale costs the same both ways, so the page never makes a small order look dear
  // Dollars on 18 December 2026, turned into euros at the rate the Dutch price gives: 1,119 euros was 1,199 dollars.
  const usd = { Amsterdam: 1199, Tokyo: 989, Shanghai: 1013, "New York": 929, Dubai: 1034, Delhi: 1081, "São Paulo": 1449, Istanbul: 1946 };
  for (const [city, price] of PRICES[1]) assert.equal(price, Math.round(usd[city] * 1119 / 1199), city);
});
test("no customers, revenue or internal figures", () => { assert.doesNotMatch(JSON.stringify([all.WORKS, PHASES, all.ME.work, BOOKED, all.GREW, EDGES, CASES]) + shows, /openai|duolingo|roblox|substack|suryansh|\bARR\b|revenue|vendor names|recruit|deprioriti|\bdropped\b|shelved|coach/i); });
