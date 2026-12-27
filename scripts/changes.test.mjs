// The change log: every branch that changes the site adds a line, and the data is fit to show.
import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const FILE = "src/data/changes.json";
const days = JSON.parse(readFileSync(root + FILE, "utf8"));
const linesOf = (list) => list.flatMap((d) => d.changes.flatMap((c) => [c.line, ...(c.small ?? [])]));
const git = (...args) => execFileSync("git", args, { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();

// Files a visitor can notice. Numbers and lists that scripts refresh are not news.
const REFRESHED = new Set(["src/data/life.json", "src/data/shipped.json", "src/data/ai.json", "public/site/reading.js", FILE]);
const isSite = (f) => /^(src|public)\//.test(f) && !REFRESHED.has(f);
const missing = (files, before, now, messages = "") => files.some(isSite) && !messages.includes("[no-log]") && !now.some((l) => !before.includes(l));

test("the check for a missing line works", () => {
  assert.equal(missing(["src/pages/stats.astro"], ["a"], ["a"]), true);
  assert.equal(missing(["src/pages/stats.astro"], ["a"], ["b", "a"]), false);
  assert.equal(missing(["src/data/life.json", "README.md", "scripts/x.mjs"], ["a"], ["a"]), false);
  assert.equal(missing(["public/site/me.js"], ["a"], ["a"], "Fix a word [no-log]"), false);
});

test("this branch adds a line to the change log if it changes the site", (t) => {
  let base;
  try { base = git("merge-base", "origin/main", "HEAD"); } catch { return t.skip("no origin/main here to compare with"); }
  const files = [...git("diff", "--name-only", base).split("\n"), ...git("ls-files", "--others", "--exclude-standard").split("\n")].filter(Boolean);
  let before = [];
  try { before = linesOf(JSON.parse(git("show", `${base}:${FILE}`))); } catch { /* the change log didn't exist yet */ }
  assert.ok(!missing(files, before, linesOf(days), git("log", "--format=%B", `${base}..HEAD`)), `Add a line to ${FILE} for what this branch changes. See "Change log" in the README.`);
});

test("days run newest first, back to the first day, and no line is said twice", () => {
  const dates = days.map((d) => d.date);
  assert.deepEqual(dates, [...new Set(dates)].sort().reverse());
  assert.equal(dates.at(-1), "2026-08-12");
  const lines = linesOf(days);
  assert.equal(new Set(lines).size, lines.length);
  for (const l of lines) assert.ok(l.length <= 110 && /[.]$/.test(l), l);
});

test("every line has a dot, and every picture exists with words for people who can't see it", () => {
  const page = readFileSync(root + "src/pages/changes.astro", "utf8");
  const dots = page.match(/const DOT[^=]*= \{([^}]*)\}/)[1];
  const used = new Set();
  for (const c of days.flatMap((d) => d.changes)) {
    assert.ok(dots.includes(`${c.part}: "--`), c.part);
    if (!c.picture) continue;
    for (const when of ["before", "after"]) {
      assert.ok(c.picture[when].length > 10);
      const f = `${c.picture.name}-${when}.webp`;
      assert.ok(existsSync(`${root}public/site/changes/${f}`), f);
      used.add(f);
    }
  }
  assert.deepEqual(readdirSync(root + "public/site/changes").sort(), [...used].sort());
});

test("only the footer links to the change log", () => {
  const hours = readFileSync(root + "src/hours/hours.html", "utf8");
  assert.equal(hours.split("{{BASE}}changes/").length, 2);
  assert.match(hours, /Other versions<\/a><a href="\{\{BASE\}\}changes\/">Change log<\/a>`;/);
});
