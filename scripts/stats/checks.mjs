// The checks that run before the nightly job writes anything. A failed check throws a CheckError: the run stops and writes nothing.
// Messages name the place that is wrong, never the value found there, because the run logs are public.
import { privateFindings } from "../books-lists.mjs";
import { CheckError, MONTHS, isDay, sum } from "./util.mjs";

export const SOURCE_NAMES = ["garmin", "workouts", "lifts", "notion-days", "books", "trips", "github"];
export const ALLOWED_FILES = ["src/data/life.json", "src/data/shipped.json"];
// The nightly job on the Mac also refreshes the reading lists. Nothing else may ever change.
export const PUBLISHED_FILES = [...ALLOWED_FILES, "public/site/reading.js"];

const fail = (where, what) => { throw new CheckError(`${where}: ${what}`); };
const isObj = (v) => v && typeof v === "object" && !Array.isArray(v);
const int = (v, max = 1e7) => Number.isInteger(v) && v >= 0 && v <= max;
const num = (v) => typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= 1e7;
const months12 = (v, ok) => Array.isArray(v) && v.length === 12 && v.every(ok);
const only = (where, o, keys) => { for (const k of Object.keys(o)) if (!keys.includes(k)) fail(where, `unknown field "${k}"`); };
const words = (s) => typeof s === "string" && s.length <= 120 && !privateFindings(s).length;
// Place names carry no digits at all, so no date or number can ride along in them.
const place = (s) => typeof s === "string" && s.length <= 120 && /^[\p{L}\p{M}\s,.'’&()-]*$/u.test(s);
const SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const is = (where, ok, what) => { if (!ok) fail(where, what); };

export function validateLife(life) {
  is("life", isObj(life), "not an object");
  only("life", life, ["counted", "sources", "years"]);
  is("life.counted", typeof life.counted === "string" && /^\d{1,2} [A-Z][a-z]+ \d{4}$/.test(life.counted), "not a date");
  is("life.sources", isObj(life.sources), "missing");
  for (const [k, v] of Object.entries(life.sources)) is(`life.sources.${k}`, SOURCE_NAMES.includes(k) && isDay(v), "not a source name and a date");
  is("life.years", isObj(life.years), "missing");
  for (const [y, b] of Object.entries(life.years)) year(`life.years.${y}`, y, b);
}

function year(w, y, b) {
  is(w, /^\d{4}$/.test(y) && isObj(b), "not a year");
  only(w, b, ["months", "steps", "stepDays", "tenKDays", "biggestDay", "workouts", "squashRank", "squashRankStart", "overHundredYears", "lifts", "sleep", "foodDays", "protein", "weighIns", "books", "trips", "countriesEver", "goals", "squashTarget", "newSkills", "frozen"]);
  if ("months" in b) is(`${w}.months`, months12(b.months, (m) => SHORT.includes(m)), "not twelve months");
  for (const k of ["steps", "foodDays", "weighIns"]) if (k in b) is(`${w}.${k}`, months12(b[k], (n) => int(n, k === "steps" ? 7e6 : 31)), "not twelve counts");
  for (const k of ["stepDays", "tenKDays"]) if (k in b) is(`${w}.${k}`, int(b[k], 366), "not a count");
  for (const k of ["squashRank", "squashRankStart", "overHundredYears", "countriesEver", "squashTarget"]) if (k in b) is(`${w}.${k}`, int(b[k], 1000), "not a count");
  if ("frozen" in b) is(`${w}.frozen`, b.frozen === true, "not true");
  if ("biggestDay" in b) {
    const d = b.biggestDay;
    is(`${w}.biggestDay`, isObj(d) && int(d.steps, 200000) && (d.month === "" || MONTHS.includes(d.month)), "wrong shape");
    only(`${w}.biggestDay`, d, ["steps", "month"]);
  }
  if ("workouts" in b) {
    only(`${w}.workouts`, b.workouts, ["strength", "squash", "other"]);
    for (const k of ["strength", "squash", "other"]) is(`${w}.workouts.${k}`, months12(b.workouts[k], (n) => int(n, 62)), "not twelve counts");
  }
  if ("sleep" in b) {
    // Written by the garmin source. Hours a night, nights recorded and nights of 7 hours or more, per month.
    only(`${w}.sleep`, b.sleep, ["avg", "nights", "sevenPlus"]);
    is(`${w}.sleep.avg`, months12(b.sleep.avg, (n) => num(n) && n <= 24), "not twelve averages");
    for (const k of ["nights", "sevenPlus"]) is(`${w}.sleep.${k}`, months12(b.sleep[k], (n) => int(n, 31)), "not twelve counts");
  }
  if ("protein" in b) {
    // Grams a day, averaged over the days with a total, and how many days that is.
    only(`${w}.protein`, b.protein, ["avg", "days"]);
    is(`${w}.protein.avg`, months12(b.protein.avg, (n) => num(n) && n <= 500), "not twelve averages");
    is(`${w}.protein.days`, months12(b.protein.days, (n) => int(n, 31)), "not twelve counts");
  }
  if ("lifts" in b) b.lifts.forEach((r, i) => is(`${w}.lifts[${i}]`, Array.isArray(r) && r.length === 5 && words(r[0]) && num(r[1]) && num(r[2]) && words(r[3]) && words(r[4]), "wrong shape"));
  if ("books" in b) b.books.forEach((r, i) => is(`${w}.books[${i}]`, Array.isArray(r) && r.length === 4 && words(r[0]) && words(r[1]) && int(r[2], 5) && r[2] >= 1 && MONTHS.includes(r[3]), "wrong shape"));
  if ("trips" in b) b.trips.forEach((r, i) => is(`${w}.trips[${i}]`, Array.isArray(r) && r.length === 3 && place(r[0]) && r[0] && MONTHS.includes(r[1]) && place(r[2]), "wrong shape (a place name can't hold digits)"));
  if ("goals" in b) b.goals.forEach((r, i) => is(`${w}.goals[${i}]`, Array.isArray(r) && r.length === 3 && words(r[0]) && num(r[1]) && words(r[2]), "wrong shape"));
  if ("newSkills" in b) is(`${w}.newSkills`, Array.isArray(b.newSkills) && b.newSkills.every(words), "wrong shape");
}

export function validateShipped(shipped) {
  // A year may list no projects yet (2027 does), so a project key only has to exist in some year.
  const known = new Set(Object.values(shipped.years ?? {}).flatMap((y) => Object.keys(y.projects ?? {})));
  is("shipped", isObj(shipped), "not an object");
  only("shipped", shipped, ["counted", "years"]);
  is("shipped.counted", typeof shipped.counted === "string" && /^\d{1,2} [A-Z][a-z]+ \d{4}$/.test(shipped.counted), "not a date");
  for (const [y, b] of Object.entries(shipped.years)) {
    const w = `shipped.years.${y}`;
    is(w, /^\d{4}$/.test(y) && isObj(b), "not a year");
    only(w, b, ["prs", "projects", "goal"]);
    is(`${w}.projects`, isObj(b.projects) && Object.values(b.projects).every((p) => isObj(p) && words(p.name) && int(p.count, 1000)), "wrong shape");
    if ("goal" in b) is(`${w}.goal`, int(b.goal, 10000), "not a count");
    b.prs.forEach((r, i) => is(`${w}.prs[${i}]`, Array.isArray(r) && r.length === 4 && isDay(r[0]) && r[0].startsWith(`${y}-`) && known.has(r[1]) &&(r[2] === 0 || r[2] === 1) && int(r[3], 1e7), "wrong row (unknown project, or not a date, flag and line count)"));
  }
}

// A trip still going on, or one that hasn't started, is never published.
export function checkTrips(evidence, today) {
  for (const end of evidence?.tripEnds ?? []) is("trips", isDay(end) && end < today, "a trip that has not ended yet");
}

// Year totals the page shows, per source. A source's new total below the old one means something was lost, not that I did less.
export function totalsOf(name, life, shipped, year) {
  const b = life.years[year] ?? {}, s = shipped.years[year];
  switch (name) {
    case "garmin": return [sum(b.steps ?? [])];
    case "workouts": return [sum(b.workouts?.strength ?? []) + sum(b.workouts?.squash ?? []) + sum(b.workouts?.other ?? [])];
    case "notion-days": return [sum(b.foodDays ?? []), sum(b.weighIns ?? [])];
    case "books": return [(b.books ?? []).length];
    case "github": return [(s?.prs ?? []).length];
    default: return [];
  }
}
export const lower = (before, after) => after.some((n, i) => n < before[i]);

// `git status --porcelain` lines. Anything but the two data files and the reading lists stops the run.
export function checkChangedFiles(lines) {
  const extra = lines.map((l) => l.slice(3).trim()).filter((f) => f && !PUBLISHED_FILES.includes(f));
  if (extra.length) fail("files", `${extra.length} file(s) changed besides the two data files`);
}
