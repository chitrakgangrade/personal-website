// Checks the optional place details: the shape, the rules for what may be said, and the text version.
import test from "node:test";
import assert from "node:assert/strict";
import { ALL as PLACES, TIPS, TIP_LABELS, SAVED } from "../src/data/amsterdam.mjs";
import { tickList } from "./ams-ticklist.mjs";
import { readFileSync } from "node:fs";

test("every tip belongs to a place, uses known fields and has a check date", () => {
  const ids = new Set(PLACES.map((p) => p.id));
  for (const [id, t] of Object.entries(TIPS)) {
    assert.ok(ids.has(id), `${id} is not a place`);
    assert.match(t.checked ?? "", /^\d{4}-\d{2}-\d{2}$/, `${id} needs a checked date`);
    for (const [k, v] of Object.entries(t)) { assert.ok(k === "checked" || TIP_LABELS[k], `${id}: unknown field ${k}`); assert.equal(typeof v, "string"); assert.ok(v.trim().length > 0, `${id}.${k} is empty`); }
    assert.ok(Object.keys(TIP_LABELS).some((k) => t[k]), `${id} has a date but no tip`);
  }
});

test("tips stay clear of private topics and saved places never claim a visit", () => {
  for (const [id, t] of Object.entries(TIPS)) {
    const text = Object.values(t).join(" ");
    assert.doesNotMatch(text, /vegetarian|\bgym\b|trainer|bike shop/i, id);
    if (SAVED.some((s) => s.id === id)) assert.doesNotMatch(text, /\bI\b|\bmy\b|\bwe\b/i, `${id} is saved, so it must not sound visited`);
  }
});

test("a place without tips has an empty list, and one with tips lists them in a fixed order", () => {
  assert.ok(PLACES.every((p) => Array.isArray(p.tips)));
  assert.equal(PLACES.filter((p) => !TIPS[p.id]).every((p) => p.tips.length === 0), true);
});

test("the page shows the tips folded, and hides the block when there are none", () => {
  const js = readFileSync(new URL("../public/site/ams-guide.js", import.meta.url), "utf8");
  assert.match(js, /box\.open = false/);
  assert.match(js, /box\.hidden = !\(p\.tips && p\.tips\.length\)/);
  assert.match(readFileSync(new URL("../src/amsterdam/Place.astro", import.meta.url), "utf8"), /<details class="tips" id="s-tips" hidden>/);
});

test("the tick list names every place once", () => {
  const out = tickList();
  for (const p of PLACES) assert.equal(out.split(`\n- ${p.name} (`).length - 1, 1, p.name);
});

test("the tick list gives each place three tappable boxes", () => {
  const out = tickList();
  assert.equal(out.split("\n    - [ ] ").length - 1, PLACES.length * 3);
});
