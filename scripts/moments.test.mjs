// The line under the clock: every moment of the day has its own words, 4 am says asleep, and nothing private or off-clock slips in.
import { test } from "node:test"; import assert from "node:assert/strict"; import { readFileSync } from "node:fs"; import vm from "node:vm";
const read = (f) => readFileSync(new URL("../public/site/" + f, import.meta.url), "utf8");
const { MOMENTS, momentOf, momentLine } = vm.runInNewContext(read("moments.js") + "\n;({ MOMENTS, momentOf, momentLine })", {});
// 2026-12-21 is a Monday. dow: 0 Sunday.
const at = (y, mo, d, h, m = 0) => ({ y, mo, d, h, m, dow: new Date(Date.UTC(y, mo - 1, d)).getUTCDay() });

test("4 in the morning is sleeping, on any day", () => {
  for (const d of [21, 23, 25, 26, 27]) assert.match(momentLine(at(2026, 12, d, 4, 25), 0) + momentLine(at(2026, 12, d, 2, 10), 0), /asleep/i);
  assert.equal(momentOf(at(2026, 12, 23, 0)), "sleep");
  assert.equal(momentOf(at(2026, 12, 23, 4, 25)), "lying");
});
test("each part of the day and week gives its own moment", () => {
  const want = [[at(2026, 12, 23, 3), "sleep"], [at(2026, 12, 23, 5), "lying"], [at(2026, 12, 23, 7), "dawn"], [at(2026, 12, 22, 10), "morning"], [at(2026, 12, 22, 12, 30), "lunch"], [at(2026, 12, 22, 14, 30), "after"],
    [at(2026, 12, 25, 17, 5), "friday"], [at(2026, 12, 25, 16), "after"], [at(2026, 12, 23, 20), "evening"], [at(2026, 12, 26, 11), "weekend"], [at(2026, 12, 26, 19), "weekendNight"],
    [at(2026, 12, 27, 11), "weekend"], [at(2026, 12, 27, 19), "sunday"], [at(2026, 12, 23, 23), "night"], [at(2026, 12, 26, 23), "night"], [at(2027, 1, 1, 15), "newYear"],
    [at(2027, 3, 28, 2, 30), "clocks"], [at(2027, 3, 27, 23), "clocks"], [at(2026, 10, 25, 3), "clocks"], [at(2027, 3, 21, 3), "sleep"], [at(2027, 3, 28, 9), "weekend"]];
  for (const [p, key] of want) assert.equal(momentOf(p), key, JSON.stringify(p));
});
test("1 January keeps the night: 4 am says asleep, the day gets the New Year lines", () => {
  assert.equal(momentOf(at(2027, 1, 1, 0, 30)), "sleep");
  assert.equal(momentOf(at(2027, 1, 1, 4, 25)), "lying");
  assert.equal(momentOf(at(2027, 1, 1, 7)), "dawn");
  assert.equal(momentOf(at(2027, 1, 1, 8)), "newYear");
  assert.equal(momentOf(at(2027, 1, 1, 21, 59)), "newYear");
  assert.equal(momentOf(at(2027, 1, 1, 23)), "night");
  assert.match(momentLine(at(2027, 1, 1, 4, 25), 0), /asleep/i);
});
test("every moment has at least 4 lines, and rare ones at least 3", () => {
  for (const [k, v] of Object.entries(MOMENTS)) assert.ok(v.lines.length >= ([ "friday", "sunday", "newYear", "clocks" ].includes(k) ? 3 : 4), k);
  for (let h = 0; h < 24; h++) for (const d of [21, 25, 26, 27]) assert.ok(MOMENTS[momentOf(at(2026, 12, d, h))], `${d} ${h}`);
});
test("opening at different times gives different words, and two visits at one time can differ", () => {
  const seen = new Set(); for (const [d, h] of [[22, 3], [22, 5], [22, 7], [22, 10], [22, 12], [22, 15], [22, 20], [26, 11], [27, 19], [22, 23]]) seen.add(momentLine(at(2026, 12, d, h, 10), 0));
  assert.equal(seen.size, 10);
  assert.notEqual(momentLine(at(2026, 12, 22, 3), 0), momentLine(at(2026, 12, 22, 3), 1));
});
test("the words stay short, fill in their blanks and keep to the rules", () => {
  const all = [];
  for (const [k, v] of Object.entries(MOMENTS)) for (const [i, l] of v.lines.entries()) all.push([k, l, momentLine({ y: 2026, mo: 12, d: 22, h: 3, m: 7, dow: 2 }, i).length]);
  for (const [k, l] of all) {
    assert.ok(l.replace("{time}", "00:00").replace("{day}", "Wednesday").length < 112, l);
    assert.ok(l.endsWith(".") || l.endsWith("”."), l);
    assert.ok(/probably|asleep|awake|Amsterdam/.test(l), l);
    for (const w of ["travel", "abroad", "holiday", "vacation", "away", "wife", "family", "doctor", "salary", "money", "garmin", "calendar"]) assert.ok(!l.toLowerCase().includes(w), `${w} in ${l}`);
    if (["morning", "lunch", "after", "friday"].includes(k)) for (const w of ["side project", "tinker", "website", "automat"]) assert.ok(!l.toLowerCase().includes(w), `${w} in work-hours line: ${l}`);
  }
  assert.ok(!momentLine(at(2026, 12, 23, 10, 5), 0).includes("{"));
});
test("the colour a moment belongs to matches the page's own rule", () => {
  const faceNow = (p) => (p.h >= 22 || p.h < 8 ? "read" : p.dow === 0 || p.dow === 6 ? "walk" : p.h < 18 ? "work" : "make");
  for (const d of [21, 22, 25, 26, 27]) for (let h = 0; h < 24; h++) assert.equal(MOMENTS[momentOf(at(2026, 12, d, h))].face, faceNow(at(2026, 12, d, h)), `${d} ${h}`);
});
test("no name in moments.js is already taken on the page, or it would not start", () => {
  const page = readFileSync(new URL("../src/hours/hours.html", import.meta.url), "utf8"), names = (t) => [...t.matchAll(/^\s{0,2}(?:const|let) (\w+)\s*=/gm)].map((m) => m[1]);
  const mine = [...read("moments.js").matchAll(/^const (\w+)\s*=/gm)].map((m) => m[1]), taken = new Set([...names(page), ...[...read("me.js").matchAll(/^const (\w+)\s*=/gm)].map((m) => m[1])]);
  for (const n of mine) assert.ok(!taken.has(n), n);
  assert.ok(page.includes("site/moments.js"));
});
