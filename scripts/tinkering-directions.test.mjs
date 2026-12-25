// Checks the hidden Tinkering previews: counts come from the shipped rows, only our own labels show, and the page stays out of search.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { tinkeringCounts, PROJECT_KEYS, UNCOUNTED } from "../src/data/tinkering-counts.mjs";

const shipped = JSON.parse(readFileSync(new URL("../src/data/shipped.json", import.meta.url), "utf8"));
const page = readFileSync(new URL("../src/pages/tinkering-directions.astro", import.meta.url), "utf8");

test("counts equal the rows per key", () => {
  const C = tinkeringCounts(shipped.years, "2026");
  for (const [key, label] of PROJECT_KEYS) {
    const n = shipped.years["2026"].prs.filter((r) => r[1] === key).length;
    assert.equal(C.bars.find((b) => b.label === label).count, n);
  }
  assert.equal(C.total, shipped.years["2026"].prs.length);
});

test("the bars add up to the total, with the rest on one line", () => {
  const C = tinkeringCounts(shipped.years, "2026");
  assert.equal(C.bars.reduce((n, b) => n + b.count, 0), C.total);
  const odd = { 2026: { prs: [["2026-12-01", "site", 1, 1], ["2026-12-02", "blog", 1, 1], ["2026-12-03", "paper", 1, 1]] } };
  const D = tinkeringCounts(odd, "2026");
  assert.equal(D.bars.find((b) => b.label === "Everything else").count, 2);
  assert.equal(D.bars.reduce((n, b) => n + b.count, 0), 3);
});

test("no text under 16px, and the top buttons fit at 375px", () => {
  assert.doesNotMatch(page, /font(-size)?:[^;}"]*\b(1[0-5])(\.\d+)?px/);
  assert.doesNotMatch(page, /font-size="(?:[0-9]|1[0-5])"/);
  assert.match(page, /\.top button \{[^}]*white-space:nowrap/);
});

test("the WhatsApp helper key is not counted as the news bot", () => {
  const rows = { 2026: { prs: [["2026-12-01", "whatsapp", 1, 5], ["2026-12-02", "bot", 1, 5]] } };
  const C = tinkeringCounts(rows, "2026");
  assert.equal(C.bars.find((b) => b.label === "A news bot on WhatsApp").count, 1);
});

test("first and last dates, and the goal", () => {
  const rows = { 2026: { prs: [["2026-12-05", "site", 1, 1], ["2026-12-01", "site", 0, 0]] }, 2027: { prs: [], goal: 100 } };
  const C = tinkeringCounts(rows, "2026");
  assert.deepEqual([C.bars[0].first, C.bars[0].last, C.goal], ["2026-12-01", "2026-12-05", 100]);
  assert.equal(C.bars[1].first, null);
});

test("every project is named in the page", () => {
  for (const name of ["Autopilot", "news bot on WhatsApp", "This site", "Triangle keychain", "Colouring book", "Fitness dashboard", "chore tracker"]) assert.ok(page.includes(name), name);
  assert.deepEqual(UNCOUNTED, ["Triangle keychain", "Colouring book", "The chore tracker"]);
});

test("page is noindex, offline and free of money, emails and data-file names", () => {
  assert.match(page, /name="robots" content="noindex"/);
  assert.doesNotMatch(page, /https?:\/\/(?!www\.w3\.org)/);
  assert.doesNotMatch(page, /\$\d|[€£₹]|@[a-z0-9-]+\.[a-z]/i);
  assert.doesNotMatch(page, /\bfetch\(|XMLHttpRequest/);
});

test("nothing moves and the page is out of the sitemap", () => {
  assert.match(page, /prefers-reduced-motion: reduce/);
  assert.doesNotMatch(page, /@keyframes|animation:\s*(?!none)[a-z]/);
  assert.match(readFileSync(new URL("../astro.config.mjs", import.meta.url), "utf8"), /tinkering-directions/);
});
