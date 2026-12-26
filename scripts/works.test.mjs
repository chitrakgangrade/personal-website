// The Working page is a list, and each product on it has a page of its own. This checks that every entry is complete and that nothing private got in.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const { WORKS, PHASES, ME } = vm.runInNewContext(readFileSync("public/site/me.js", "utf8") + "\n;({ WORKS, PHASES, ME })", {});

test("every product has its words, kept short", () => {
  assert.equal(new Set(WORKS.map((w) => w.slug)).size, WORKS.length);
  for (const w of WORKS) {
    assert.match(w.slug, /^[a-z0-9-]+$/); assert.ok(PHASES[w.state], `${w.slug} ${w.state}`); assert.match(w.since, /^20\d\d to (20\d\d|now)$/);
    for (const k of ["name", "place", "line", "what", "mine"]) assert.ok(w[k]?.length, `${w.slug} ${k}`);
    assert.ok(w.line.length <= 80, `${w.slug}: the line is too long for the list`);
    assert.ok([...w.what, w.after, w.mine, w.hard].join(" ").split(" ").length <= (w.state === "now" ? 210 : 120), `${w.slug}: too many words`);
    if (w.go) assert.match(w.go[1], /^https:\/\//);
  }
});
test("every group has something in it", () => { for (const s of Object.keys(PHASES)) assert.ok(WORKS.some((w) => w.state === s), s); });
test("the Amsterdam table adds up", () => {
  const t = WORKS.find((w) => w.table).table, euro = (s) => +s.slice(1), [vat, city, pay] = t[2], VAT = [9, 21, 21], CITY = [12.5, 12.5, 16];
  for (const i of [0, 1, 2]) { assert.equal(euro(vat[i + 1]), 2 * VAT[i]); assert.equal(euro(city[i + 1]), 2 * CITY[i]); assert.equal(euro(pay[i + 1]), 200 + euro(vat[i + 1]) + euro(city[i + 1])); }
});
test("no customers, revenue or internal figures", () => { assert.doesNotMatch(JSON.stringify([WORKS, PHASES, ME.work]), /openai|duolingo|roblox|substack|\bARR\b|revenue|penalt|vendor|recruit|deprioriti|\bdropped\b|\$/i); });
