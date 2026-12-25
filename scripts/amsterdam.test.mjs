// Checks "One day in Amsterdam" on the Travel page: which stop the day starts on, the rain stop, the three views and the safety rules.
import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { readFileSync } from "node:fs";

const hours = readFileSync(new URL("../src/hours/hours.html", import.meta.url), "utf8");
const me = readFileSync(new URL("../public/site/me.js", import.meta.url), "utf8");
const line = (start) => hours.split("\n").find((l) => l.trim().startsWith(start));

// visitStart is a one-line arrow function, so it can be run on its own.
const visitStart = vm.runInNewContext("(" + /const visitStart = (\(h, m\) => .*?);\n/.exec(hours)[1] + ")");

test("the day starts on the stop for Amsterdam time", () => {
  assert.equal(visitStart(8, 0), 0); // Morning
  assert.equal(visitStart(11, 0), 1); // Before lunch
  assert.equal(visitStart(13, 0), 2); // Lunch
  assert.equal(visitStart(19, 0), 4); // Night
  assert.equal(visitStart(3, 0), 4); // Night, small hours
});

test("the edges of each stop fall where the spec says", () => {
  assert.equal(visitStart(5, 59), 4);
  assert.equal(visitStart(6, 0), 0);
  assert.equal(visitStart(10, 29), 0);
  assert.equal(visitStart(10, 30), 1);
  assert.equal(visitStart(11, 59), 1);
  assert.equal(visitStart(12, 0), 2);
  assert.equal(visitStart(17, 59), 2);
  assert.equal(visitStart(18, 0), 4);
  for (let h = 0; h < 24; h++) for (const m of [0, 30, 59]) assert.notEqual(visitStart(h, m), 3, "never starts on the rain stop");
});

test("the rain stop is Tuschinski, and sits between Lunch and Night", () => {
  const stops = /VISIT = \[.*?\[\n([\s\S]*?)\n\s*\]\s*\];/.exec(me);
  assert.ok(stops, "VISIT found in me.js");
  const names = [...stops[1].matchAll(/\["[^"]*", "([^"]*)"/g)].map((x) => x[1]);
  assert.deepEqual(names, ["a Sense of Place", "Herengracht", "The Madras Diaries", "Tuschinski", "Paradiso"]);
  assert.match(hours, /const VISIT_RAIN = 3;/);
  assert.match(hours, /\[0, 1, 2, \.\.\.\(rain \? \[VISIT_RAIN\] : \[\]\), 4\]/);
  // Turning rain off while on the rain stop falls back to Lunch.
  assert.match(hours, /if \(!rain && at === VISIT_RAIN\) at = 2;/);
});

test("the default view is the dial, with a slider named after the place", () => {
  assert.match(hours, /: "dial";/);
  assert.match(hours, /role="slider" tabindex="0" aria-label="Time of day in Amsterdam"/);
  assert.match(hours, /aria-valuetext", `\$\{item\[1\]\}, \$\{item\[0\]\.toLowerCase\(\)\}`/);
  assert.match(hours, /ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1/);
  assert.match(hours, /id="amsterdam"/);
});

test("the places are read from VISIT, not typed again in the page", () => {
  for (const name of ["Herengracht", "Madras Diaries", "Tuschinski", "Paradiso", "Sense of Place"]) assert.ok(!hours.includes(name), name);
  assert.match(hours, /VISIT\[2\]\[at\]/);
  assert.match(hours, /map\(n \+ " Amsterdam"\)/);
});

test("nothing animates on load, and reduced motion is covered", () => {
  // The colour transition class is only added after two frames.
  assert.match(hours, /\.vdial\.live \{ transition: background-color/);
  assert.ok(!/\.vdial \{[^}]*transition/.test(hours));
  assert.match(hours, /requestAnimationFrame\(\(\) => requestAnimationFrame\(\(\) => dial\.classList\.add\("live"\)\)\)/);
  assert.match(hours, /@media \(prefers-reduced-motion: reduce\) \{ \*, \*::before, \*::after, ::details-content \{ transition-duration: 1ms !important/);
});

test("the ticket share link ends in #amsterdam, and nothing is stored or located", () => {
  assert.match(hours, /location\.href\.split\("#"\)\[0\] \+ "#amsterdam"/);
  assert.match(hours, /navigator\.share/);
  assert.match(hours, /clipboard\.writeText/);
  const mine = hours.slice(hours.indexOf("const VISIT_RAIN"), hours.indexOf('dial.classList.add("live")'));
  assert.ok(mine.length > 3000, "found the Amsterdam code");
  for (const bad of ["localStorage", "sessionStorage", "geolocation", "document.cookie", "fetch("]) assert.ok(!mine.includes(bad), bad);
});

test("touch targets are 44px and the page's inline script still parses", () => {
  assert.match(hours, /\.vbtn \{[^}]*min-height: 44px/);
  assert.match(hours, /\.vtrack \{ position: relative; height: 56px;/);
  const scripts = [...hours.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
  assert.ok(scripts.length > 0);
  for (const s of scripts) new vm.Script(s.replaceAll("{{BASE}}", "/"));
});

// The dial once picked up the page's own .go (a pill button), .sun (a huge circle) and .when rules and rendered broken.
test("the dial's class names don't collide with the page's own", () => {
  const css = hours.slice(hours.indexOf("<style"), hours.indexOf("</style>"));
  const own = css.slice(css.indexOf("/* One day in Amsterdam"), css.indexOf(".vtix {"));
  const rest = css.replace(own, "");
  const used = new Set([...own.matchAll(/\.([a-z][\w-]*)/g)].map((m) => m[1]).filter((c) => !/^v/.test(c)));
  for (const c of used) {
    if (["rain", "moon", "soft", "psoft", "drop", "now", "place", "nm", "ln", "hint", "live"].includes(c) === false) continue;
    // A class we reuse without a v prefix must not be styled on its own elsewhere on the page.
    if (["soft", "drop"].includes(c)) continue;
    assert.doesNotMatch(rest, new RegExp("(^|[\\s,}])\\." + c + "\\s*[{,]", "m"), "." + c + " is styled elsewhere");
  }
  for (const bad of ["go", "sun", "when"]) assert.doesNotMatch(own, new RegExp("\\.vdial[^{]*\\." + bad + "\\b"), bad);
  assert.doesNotMatch(hours.slice(hours.indexOf("const visitHtml"), hours.indexOf("const visitWire")), /class="(sun|go|when)\b/);
});

test("only the walk exhibit wires the Amsterdam section", () => {
  assert.match(line("walk: () => { atlasDraw();"), /visitWire\(\); \},$/);
});
