// Nightly job: saves Claude Code token counts per day into src/data/ai.json, then commits that one file to main.
// Counts only. ccusage's JSON is parsed, never the raw session files, and no cost fields are read.
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

// Pinned on purpose: upgrading is a deliberate edit, because the output shape is not a promise.
export const CCUSAGE = "ccusage@20.1.4";
// A project whose name contains this word is my team of agents; everything else is me.
export const TEAM_WORD = "autopilot";
export const FILE = fileURLToPath(new URL("../src/data/ai.json", import.meta.url));
const KEYS = ["input", "output", "cacheWrite", "cacheRead"];
const FROM = { input: "inputTokens", output: "outputTokens", cacheWrite: "cacheCreationTokens", cacheRead: "cacheReadTokens" };
const zero = () => ({ input: 0, output: 0, cacheWrite: 0, cacheRead: 0 });
const total = (c) => c.input + c.output + c.cacheWrite;

const isCount = (n) => typeof n === "number" && Number.isFinite(n) && n >= 0 && Number.isInteger(n);

// Turns ccusage's `claude daily --instances --json` output into { "2026-12-01": { me: {...}, team: {...} } }.
// Throws on anything unexpected, so a changed format makes the job go red instead of saving wrong numbers.
export function parseUsage(raw) {
  const projects = raw?.projects;
  if (!projects || typeof projects !== "object" || Array.isArray(projects)) throw new Error("ccusage output has no 'projects' key");
  const days = {};
  for (const [name, rows] of Object.entries(projects)) {
    if (!Array.isArray(rows)) throw new Error("ccusage output: a project is not a list of days");
    const bucket = name.toLowerCase().includes(TEAM_WORD) ? "team" : "me";
    for (const row of rows) {
      const date = row?.date ?? row?.period;
      if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error("ccusage output: a day has no usable date");
      const day = (days[date] ??= { me: zero(), team: zero() });
      for (const k of KEYS) {
        const v = row[FROM[k]];
        if (!isCount(v)) throw new Error(`ccusage output: ${FROM[k]} is not a whole number`);
        day[bucket][k] += v;
      }
    }
  }
  if (!Object.keys(days).length) throw new Error("ccusage output has no days");
  return days;
}

// Merges new days into the stored file. A stored day is never lowered (old logs may have been cleaned up);
// a higher figure replaces it, because today fills in through the day.
export function merge(stored, fresh, today) {
  const days = { ...(stored?.days ?? {}) };
  for (const [date, day] of Object.entries(fresh)) {
    const old = days[date];
    const sum = (d) => total(d.me) + total(d.team) + d.me.cacheRead + d.team.cacheRead;
    if (!old || sum(day) > sum(old)) days[date] = day;
  }
  const dates = Object.keys(days).sort();
  return { counted: today, since: dates[0], days: Object.fromEntries(dates.map((d) => [d, days[d]])) };
}

export const toJson = (data) => JSON.stringify(data, null, 2) + "\n";

function run() {
  const out = execFileSync("npx", ["--yes", CCUSAGE, "claude", "daily", "--instances", "--json", "--offline"], { encoding: "utf8", maxBuffer: 1 << 28 });
  const fresh = parseUsage(JSON.parse(out));
  const stored = existsSync(FILE) ? JSON.parse(readFileSync(FILE, "utf8")) : { days: {} };
  const today = new Date().toISOString().slice(0, 10);
  writeFileSync(FILE, toJson(merge(stored, fresh, today)));
  // Data file only, straight to main. No pull request, and no second route if main refuses.
  execFileSync("git", ["add", "src/data/ai.json"], { stdio: "inherit" });
  try { execFileSync("git", ["diff", "--cached", "--quiet", "--", "src/data/ai.json"]); console.log("No change."); return; } catch { /* there is a change */ }
  execFileSync("git", ["commit", "-m", "Update AI usage counts", "--", "src/data/ai.json"], { stdio: "inherit" });
  try { execFileSync("git", ["push", "origin", "HEAD:main"], { stdio: "inherit" }); }
  catch { throw new Error("main refused the push. The page keeps the last numbers. Check the git login on this computer."); }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try { run(); } catch (e) { console.error(`AI usage snapshot failed: ${e.message}`); process.exit(1); }
}
