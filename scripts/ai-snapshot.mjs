// Nightly job: saves Claude Code token counts per day into src/data/ai.json. It writes the file and stops; it does not
// commit or push (how the file gets published is a separate decision, see the README).
// My own sessions come from ccusage's JSON. My team of agents runs with session saving off, so ccusage can't see them:
// their counts come from Autopilot's own run logs (logs/<run>/*.jsonl). Counts only: no cost fields, prompts or names are read.
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync, existsSync, readdirSync, statSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

// Pinned on purpose: upgrading is a deliberate edit, because the output shape is not a promise.
export const CCUSAGE = "ccusage@20.1.4";
// A ccusage project whose name contains this word is an Autopilot run. Those are skipped there and counted from the run
// logs instead, so nothing is counted twice.
export const TEAM_WORD = "autopilot";
// Where Autopilot keeps its run logs. Override with AUTOPILOT_LOGS or the first argument.
export const DEFAULT_LOGS = join(homedir(), "Claude", "autopilot", "logs");
export const FILE = fileURLToPath(new URL("../src/data/ai.json", import.meta.url));
const KEYS = ["input", "output", "cacheWrite", "cacheRead"];
const FROM = { input: "inputTokens", output: "outputTokens", cacheWrite: "cacheCreationTokens", cacheRead: "cacheReadTokens" };
const zero = () => ({ input: 0, output: 0, cacheWrite: 0, cacheRead: 0 });
const total = (c) => c.input + c.output + c.cacheWrite;

const isCount = (n) => typeof n === "number" && Number.isFinite(n) && n >= 0 && Number.isInteger(n);

const dayOf = (ms) => new Date(ms).toLocaleDateString("en-CA"); // local date, YYYY-MM-DD, as ccusage uses

// Turns ccusage's `claude daily --instances --json` output into { "2026-12-01": { me: {...}, team: {...} } }.
// Autopilot projects are skipped here (team comes from the run logs). Throws on anything unexpected, so a changed
// format makes the job go red instead of saving wrong numbers.
export function parseUsage(raw) {
  const projects = raw?.projects;
  if (!projects || typeof projects !== "object" || Array.isArray(projects)) throw new Error("ccusage output has no 'projects' key");
  const days = {};
  for (const [name, rows] of Object.entries(projects)) {
    if (!Array.isArray(rows)) throw new Error("ccusage output: a project is not a list of days");
    if (name.toLowerCase().includes(TEAM_WORD)) continue;
    const bucket = "me";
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
  return days;
}

const addUsage = (into, u) => {
  for (const [k, f] of Object.entries({ input: "input_tokens", output: "output_tokens", cacheWrite: "cache_creation_input_tokens", cacheRead: "cache_read_input_tokens" })) {
    const v = u[f] ?? 0; // a reply with no cache fields is normal, but a non-number is not
    if (!isCount(v)) throw new Error(`run log: ${f} is not a whole number`);
    into[k] += v;
  }
};

// Reads one run log (JSON lines) and returns its usage counts. Each reply is counted once, by message id (streamed
// replies repeat). If a log has no replies, its final "result" line is used instead. Lines that aren't JSON are skipped.
export function parseRunLog(text) {
  const replies = new Map();
  let result = null;
  for (const line of text.split("\n")) {
    if (!line.trim()) continue;
    let ev;
    try { ev = JSON.parse(line); } catch { continue; }
    const u = ev?.message?.usage;
    if (ev?.type === "assistant" && u && typeof u === "object") replies.set(ev.message.id ?? `line-${replies.size}`, u);
    else if (ev?.type === "result" && ev.usage && typeof ev.usage === "object") result = ev.usage;
  }
  const out = zero();
  if (replies.size) for (const u of replies.values()) addUsage(out, u);
  else if (result) addUsage(out, result);
  return out;
}

// Adds up every logs/<run>/*.jsonl under `dir` into team days, dated by the file's last-written day.
// A missing folder is an error, not zero, so a wrong path can't quietly show an empty team.
export function readTeamDays(dir) {
  if (!existsSync(dir)) throw new Error(`Autopilot run logs not found. Set AUTOPILOT_LOGS to the logs folder.`);
  const days = {};
  for (const run of readdirSync(dir)) {
    const runDir = join(dir, run);
    if (!statSync(runDir).isDirectory()) continue;
    for (const f of readdirSync(runDir)) {
      if (!f.endsWith(".jsonl")) continue;
      const file = join(runDir, f);
      const used = parseRunLog(readFileSync(file, "utf8"));
      const date = dayOf(statSync(file).mtimeMs);
      const day = (days[date] ??= zero());
      for (const k of KEYS) day[k] += used[k];
    }
  }
  return days;
}

// Puts my days and the team's days together. Throws if both are empty, so a broken run writes nothing.
export function combine(meDays, teamDays) {
  const days = {};
  for (const [date, d] of Object.entries(meDays)) days[date] = { me: d.me, team: zero() };
  for (const [date, t] of Object.entries(teamDays)) {
    days[date] ??= { me: zero(), team: zero() };
    days[date].team = t;
  }
  for (const [date, d] of Object.entries(days)) if (!Object.values(d.me).concat(Object.values(d.team)).some((n) => n)) delete days[date];
  if (!Object.keys(days).length) throw new Error("no days found in ccusage output or the run logs");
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
  const logs = process.argv[2] ?? process.env.AUTOPILOT_LOGS ?? DEFAULT_LOGS;
  const fresh = combine(parseUsage(JSON.parse(out)), readTeamDays(logs));
  const stored = existsSync(FILE) ? JSON.parse(readFileSync(FILE, "utf8")) : { days: {} };
  const today = dayOf(Date.now());
  writeFileSync(FILE, toJson(merge(stored, fresh, today)));
  // Writes the file only. Committing and publishing it is left to whoever runs this, until that design is agreed.
  console.log(`Wrote src/data/ai.json (${Object.keys(fresh).length} days seen).`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try { run(); } catch (e) { console.error(`AI usage snapshot failed: ${e.message}`); process.exit(1); }
}
