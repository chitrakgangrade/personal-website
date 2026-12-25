// The Tinkering page is one evening and the morning after. This checks that the times, the dots and the words agree.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const { DAY, EVENING, NIGHT, DESK, PHONE } = vm.runInNewContext(readFileSync("public/site/me.js", "utf8") + "\n;({ DAY, EVENING, NIGHT, DESK, PHONE })", {});
const page = readFileSync("src/hours/hours.html", "utf8"), busy = (t) => DAY.find((d) => t < d[1])[2];

test("the day has no gaps and starts on whole dots", () => {
  assert.equal(DAY[0][0], 0); assert.equal(DAY.at(-1)[1], 1440);
  DAY.forEach(([a, b], i) => { assert.ok(a % 10 === 0 && b > a, `${a}`); if (i) assert.equal(a, DAY[i - 1][1]); });
});
test("the evening runs forwards, past midnight once", () => {
  const t = EVENING.map((e) => (e.at < 1080 ? e.at + 1440 : e.at)); assert.equal([...t].sort((a, b) => a - b).join(), t.join()); assert.ok(t.every((x) => x % 10 === 0));
  for (const e of EVENING) assert.ok(e.head && e.note && e.short && page.includes(`${e.id}: () =>`), e.id);
});
test("every program on the night shift, the messages and the merge are lit on the day too", () => {
  for (const [at] of NIGHT.shift) assert.equal(busy(at), "run", `${at}`);
  assert.equal(busy(EVENING.find((e) => e.id === "phone").at), "run"); assert.equal(busy(EVENING.find((e) => e.id === "merge").at), "me");
});
test("the desk has a line for every press, and nothing private is named", () => {
  assert.equal(DESK.duck.say.length, 5); assert.equal(DESK.keys.say.length, DESK.keys.sides.length);
  assert.doesNotMatch(JSON.stringify([EVENING, NIGHT, DESK, PHONE, DAY]), /warren|autopilot|travelshoppr|\d+ ?%|€|\$/i);
});
