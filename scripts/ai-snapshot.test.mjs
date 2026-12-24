// Tests for the AI usage numbers: the me/team split, the never-lower rule, bad input, and what the page works out from the file.
// Everything here uses made-up ccusage output. No network, no real logs.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parseUsage, merge, toJson, FILE } from "./ai-snapshot.mjs";
import { aiView } from "../src/data/ai-view.mjs";

const row = (date, i, o, w, r, extra = {}) => ({ date, inputTokens: i, outputTokens: o, cacheCreationTokens: w, cacheReadTokens: r, ...extra });
const fake = () => ({
  projects: {
    "-Users-x-Claude-autopilot-workspaces-site": [row("2026-12-01", 10, 20, 30, 400, { totalCost: 9.9 })],
    "-Users-x-code-thing": [row("2026-12-01", 1, 2, 3, 40), row("2026-12-02", 5, 5, 5, 5)],
  },
});

test("projects with 'autopilot' in the name count as team, the rest as me", () => {
  const d = parseUsage(fake());
  assert.deepEqual(d["2026-12-01"].team, { input: 10, output: 20, cacheWrite: 30, cacheRead: 400 });
  assert.deepEqual(d["2026-12-01"].me, { input: 1, output: 2, cacheWrite: 3, cacheRead: 40 });
  assert.equal(d["2026-12-02"].team.input, 0);
});

test("cost fields and project names never reach the saved file", () => {
  const out = toJson(merge({ days: {} }, parseUsage(fake()), "2026-12-02"));
  assert.doesNotMatch(out, /cost|9\.9|autopilot|thing|Users/i);
});

test("a stored day is never lowered, a higher one replaces it", () => {
  const stored = merge({ days: {} }, parseUsage(fake()), "2026-12-02");
  const lower = parseUsage({ projects: { p: [row("2026-12-01", 1, 1, 1, 1)] } });
  assert.deepEqual(merge(stored, lower, "2026-12-03").days["2026-12-01"], stored.days["2026-12-01"]);
  const higher = parseUsage({ projects: { p: [row("2026-12-01", 999, 1, 1, 1)] } });
  assert.equal(merge(stored, higher, "2026-12-03").days["2026-12-01"].me.input, 999);
});

test("merge keeps older days, sets since to the first day and counted to the run date", () => {
  const stored = merge({ days: {} }, parseUsage(fake()), "2026-12-02");
  const next = merge(stored, parseUsage({ projects: { p: [row("2026-12-05", 1, 1, 1, 1)] } }), "2026-12-05");
  assert.equal(next.since, "2026-12-01");
  assert.equal(next.counted, "2026-12-05");
  assert.deepEqual(Object.keys(next.days), ["2026-12-01", "2026-12-02", "2026-12-05"]);
});

test("bad or empty ccusage output throws, so nothing is written", () => {
  assert.throws(() => parseUsage(null));
  assert.throws(() => parseUsage({}));
  assert.throws(() => parseUsage({ daily: [] }));
  assert.throws(() => parseUsage({ projects: {} }));
  assert.throws(() => parseUsage({ projects: { p: "x" } }));
  assert.throws(() => parseUsage({ projects: { p: [row("2026-12-01", "7", 1, 1, 1)] } }));
  assert.throws(() => parseUsage({ projects: { p: [row("2026-12-01", 1.5, 1, 1, 1)] } }));
  assert.throws(() => parseUsage({ projects: { p: [{ date: "2026-12-01", inputTokens: 1 }] } }));
  assert.throws(() => parseUsage({ projects: { p: [row("yesterday", 1, 1, 1, 1)] } }));
});

test("the real ai.json holds only dates, counts and the two bucket names", () => {
  const f = JSON.parse(readFileSync(FILE, "utf8"));
  assert.deepEqual(Object.keys(f).sort(), ["counted", "days", "since"]);
  for (const [date, day] of Object.entries(f.days)) {
    assert.match(date, /^\d{4}-\d{2}-\d{2}$/);
    assert.deepEqual(Object.keys(day).sort(), ["me", "team"]);
    for (const b of Object.values(day)) {
      assert.deepEqual(Object.keys(b).sort(), ["cacheRead", "cacheWrite", "input", "output"]);
      for (const n of Object.values(b)) assert.ok(Number.isInteger(n) && n >= 0);
    }
  }
  assert.doesNotMatch(readFileSync(FILE, "utf8"), /[$€£]|cost|spent/i);
});

test("the page shows nothing when the file has no days", () => {
  assert.equal(aiView({ counted: null, since: null, days: {} }), null);
  assert.equal(aiView(undefined), null);
});

test("page numbers equal the sums in the file", () => {
  const stored = merge({ days: {} }, parseUsage({
    projects: {
      a: [row("2026-11-30", 100, 100, 100, 5000), row("2026-12-02", 10, 10, 10, 50)],
      "x-autopilot": [row("2026-12-02", 300, 300, 300, 7000)],
    },
  }), "2026-12-03");
  const v = aiView(stored);
  assert.equal(v.facts.total, 300 + 30 + 900);
  assert.equal(v.facts.share, Math.round((900 / 1230) * 100));
  assert.equal(v.facts.busy, 930);
  assert.equal(v.facts.busyDay, "2 December");
  assert.equal(v.facts.days, 4);
  assert.equal(v.rows.length, 4, "one column per day from since to counted, gaps included");
  assert.equal(v.rows.at(-1).date, "2026-12-03");
  assert.equal(v.tips[1], "1 December: nothing counted");
  assert.equal(v.tips[0], "30 November: 300 tokens (300 me, 0 team)");
  assert.deepEqual(v.months.map((m) => [m.name, m.me + m.team, m.cache]), [["November", 300, 5000], ["December", 930, 7050]]);
});

test("axis labels: first day, each 1st, and the 8th, 15th and 22nd only", () => {
  const stored = { since: "2026-11-25", counted: "2026-12-24", days: { "2026-11-25": { me: { input: 1, output: 0, cacheWrite: 0, cacheRead: 0 }, team: { input: 0, output: 0, cacheWrite: 0, cacheRead: 0 } } } };
  const labels = aiView(stored).labels;
  assert.equal(labels.length, 30);
  assert.deepEqual(labels.map((l, i) => [l, i]).filter(([l]) => l), [["25 Nov", 0], ["1 Dec", 6], ["8", 13], ["15", 20], ["22", 27]]);
});

test("a month with nothing counted is left out of the table", () => {
  const z = { input: 0, output: 0, cacheWrite: 0, cacheRead: 0 };
  const v = aiView({ since: "2026-12-30", counted: "2027-01-02", days: { "2026-12-30": { me: { ...z, input: 5 }, team: z } } });
  assert.deepEqual(v.months.map((m) => m.name), ["December"]);
});
