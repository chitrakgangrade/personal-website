// The quiet minute on the Reading side: a minute long, only starts when pressed, can be left, still when motion is reduced, nothing from outside.
import { test } from "node:test"; import assert from "node:assert/strict"; import { readFileSync } from "node:fs"; import vm from "node:vm";
const read = (f) => readFileSync(new URL(f, import.meta.url), "utf8");
const page = read("../src/hours/hours.html");
const { QUIET } = vm.runInNewContext(read("../public/site/me.js") + "\n;({ QUIET })", {});
const style = page.slice(page.indexOf("/* One quiet minute."), page.indexOf("/* Music stays"));
test("it lasts a minute and says only what is known", () => {
  assert.equal(QUIET.seconds, 60);
  const text = JSON.stringify(QUIET).toLowerCase();
  for (const w of ["since", "every day", "daily", "streak", "health", "benefit", "stress", "lumbini", "monastery", "transcendental", "mantra"]) assert.ok(!text.includes(w), w);
});
test("it is on the Reading side only, and starts only on a press", () => {
  const read = page.slice(page.indexOf("    read: () =>"), page.indexOf("  const SIFT"));
  assert.ok(read.includes("data-hush"));
  for (const side of ["work: () =>", "make: () =>", "walk: () =>"]) assert.ok(!page.slice(page.indexOf(side), page.indexOf("    read: () =>")).includes("data-hush"), side);
  assert.ok(!/(?<!on )\.quiet-dot\s*\{[^}]*animation/.test(style), "the dot is still until the cover is on");
  assert.ok(/\.quiet\.on \.quiet-dot\s*\{[^}]*animation/.test(style));
});
test("Escape, a press and a page change all end it, and reduced motion stops the dot", () => {
  assert.ok(/key === "Escape"/.test(page) && page.includes('$("quiet").addEventListener("click"') && page.includes('addEventListener("hashchange", () => rest(false))'));
  assert.ok(/prefers-reduced-motion: reduce\) \{ \.quiet-dot, \.quiet\.on \.quiet-dot \{[^}]*animation: none/.test(style));
});
test("it asks the network for nothing", () => {
  assert.ok(!/https?:|url\(|@import/.test(style));
  assert.ok(!/fetch\(|XMLHttpRequest|new Audio|<audio/.test(page.slice(page.indexOf("// One quiet minute."), page.indexOf("let wideNow"))));
});
