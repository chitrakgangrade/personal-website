// Checks the "Before you land" tiles on the Amsterdam page: the data, the folded markup and the text version.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { READY, READY_CHECKED } from "../src/data/amsterdam.mjs";

const page = readFileSync(new URL("../src/pages/amsterdam.astro", import.meta.url), "utf8");
const text = readFileSync(new URL("../src/utils/agent-text.mjs", import.meta.url), "utf8");

test("two tiles, Apps and Groceries, with a checked date", () => {
  assert.deepEqual(READY.map((t) => t.name), ["Apps", "Groceries"]);
  assert.match(READY_CHECKED, /^\d{1,2} \w+ \d{4}$/);
});

test("apps link to official pages over https, and the ClassPass tip says it renews", () => {
  const apps = READY[0].tips;
  assert.deepEqual(apps.map((t) => t[0]), ["ClassPass", "Buienradar", "TicketSwap"]);
  for (const [, , href] of apps) assert.match(href, /^https:\/\/(www\.)?[a-z.]+\//);
  assert.match(apps[0][1], /renews by itself/);
});

test("the basket has three safe and three strange things", () => {
  assert.equal(READY[1].basket.safe.length, 3);
  assert.equal(READY[1].basket.strange.length, 3);
});

test("tiles are closed native details that close each other, with no logos or affiliate links", () => {
  assert.match(page, /<details class="tile" name="ready">/);
  assert.ok(!/<details[^>]* open/.test(page.split('id="ready"')[1].split('id="ride"')[0]));
  for (const t of READY) for (const [, , href] of t.tips) assert.ok(!/[?&](ref|aff|utm)/i.test(href), href);
});

test("the text version lists the tiles", () => {
  assert.match(text, /## Before you land/);
});
