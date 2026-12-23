// Checks the Working page words in public/site/me.js: what is listed, the links, and the one-case quiz.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const src = readFileSync(new URL("../public/site/me.js", import.meta.url), "utf8");
const page = readFileSync(new URL("../src/hours/hours.html", import.meta.url), "utf8");
const { ME, BUILT, CASES } = vm.runInNewContext(src + "\n;({ ME, BUILT, CASES })", {});
const all = JSON.stringify([ME.work, BUILT]);

test("the list starts with the Stripe Tax API and names the other work", () => {
  const names = BUILT[2].map((b) => b[0]);
  assert.match(names[0], /^Stripe Tax API/);
  for (const w of ["Registrations", "Restaurants", "Shopping", "Flipkart"]) assert.ok(names.some((n) => n.includes(w)), w);
});

test("at most four links, all https, and the Flipkart one is Google's study of the product", () => {
  const links = BUILT[2].map((b) => b[1]).filter(Boolean);
  assert.ok(links.length <= 4);
  assert.ok(links.every((l) => l.startsWith("https://")));
  const flip = BUILT[2].find((b) => b[0] === "Flipkart Lite");
  assert.match(flip[2], /case study about the product/);
  assert.doesNotMatch(flip[2], /70|tripled/);
});

test("the words keep to the facts and the voice", () => {
  assert.doesNotMatch(all, /!|passionate|leverage|driven|synergy|journey|results-oriented/i);
  assert.doesNotMatch(all, /more than 40|first commercial|revenue/i);
  assert.match(all, /dozens of countries/);
});

test("the quiz copes with one case: no next button, no lamp tally, no jump to an end screen", () => {
  assert.equal(CASES.length, 1);
  assert.match(page, /CASES\.length > 1 \? `<button type="button" class="go" data-next>/);
  assert.match(page, /CASES\.length > 1 \? `<span class="lamps seen" id="tally">/);
});
