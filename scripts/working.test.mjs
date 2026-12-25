// The four "what I am working on" pieces on the Tinkering side: their words are complete, they keep private names out,
// the existing parts stay in order, and every button the markup draws has a handler.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import vm from "node:vm";

const { WORKING } = vm.runInNewContext(readFileSync("public/site/me.js", "utf8") + "\n;({ WORKING })", {});
const html = readFileSync("src/hours/hours.html", "utf8");

test("every piece says what is still wrong, and the flow ends at the one step that waits for me", () => {
  for (const k of ["flow", "colour", "keys", "bot"]) assert.ok(WORKING[k].head && WORKING[k].note && WORKING[k].wrong.length > 20, k);
  assert.equal(WORKING.flow.steps.length, 6); assert.match(WORKING.flow.steps[5][1], /Only I/);
  assert.equal(WORKING.keys.lines.length, 3);
});

test("the news bot is never named and the example shows no holdings, money or numbers", () => {
  const text = JSON.stringify(WORKING);
  assert.doesNotMatch(text, /warren|\$\d|€|£|\d/i);
  assert.match(WORKING.bot.tag, /made up/);
  assert.equal(WORKING.bot.head, "A news bot on WhatsApp");
});

test("the new pieces sit after the chore tracker and before the big line, and the old parts are still there", () => {
  const make = html.match(/make: \(\) => `<section class="big" aria-label="Games">[\s\S]*?\n    walk:/)[0];
  const order = ["aria-label=\"Games\"", "One day, ten minutes to a dot", "CHORES.head", "WORKBITS()"].map((s) => make.indexOf(s));
  assert.ok(order.every((n) => n >= 0) && order.every((n, i) => !i || n > order[i - 1]), order.join());
  assert.ok(html.indexOf('<div id="exhibit"></div>') < html.indexOf('id="position"') && html.indexOf('id="position"') < html.indexOf("<h2>Writing</h2>"));
});

test("the page's own script still parses, and the pieces draw without errors", () => {
  const scripts = [...html.matchAll(/<script(?![^>]*src)[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
  assert.ok(scripts.length > 0); for (const s of scripts) new vm.Script(s.replace(/^\s*import .*$/gm, ""));
  const body = html.match(/const WORKBITS = \(\) => \{[\s\S]*?\n  \};/)[0];
  const out = vm.runInNewContext(body + "\nWORKBITS()", { WORKING });
  assert.doesNotMatch(out, /undefined|NaN/); assert.equal((out.match(/<section class="big"/g) || []).length, 4);
});

test("every control the new pieces draw is wired, and the colouring toy needs no picture file", () => {
  for (const hook of ["data-flow", "data-flip", "data-turn"]) assert.ok(html.includes(`closest("[${hook}]")`), hook);
  assert.ok(!existsSync("public/site/duck.png"));
  assert.doesNotMatch(html.match(/const WORKBITS[\s\S]*?const EXHIBIT/)[0], /<img|https?:\/\//);
});
