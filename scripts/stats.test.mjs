// Tests for the nightly stats job. Everything runs on made-up fixtures: no network, no keys.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { format, lastUpdated, parseCsv, sheetDay, titleDay, CheckError, SourceError } from "./stats/util.mjs";
import { validateLife, validateShipped, checkChangedFiles, checkTrips } from "./stats/checks.mjs";
import { runStats } from "./stats/run.mjs";
import garmin, { fromDays, sleepOf } from "./stats/sources/garmin.mjs";
import workouts, { fromRows as workoutRows, sheetFor } from "./stats/sources/workouts.mjs";
import lifts, { fromNotes as liftNotes, topSet } from "./stats/sources/lifts.mjs";
import notionDays from "./stats/sources/notion-days.mjs";
import { fromPages as bookPages } from "./stats/sources/books.mjs";
import { fromHistory as tripPages, monthOf } from "./stats/sources/trips.mjs";
import { row, fromRows as prRows } from "./stats/sources/github.mjs";

const real = (f) => readFileSync(new URL(`../src/data/${f}`, import.meta.url), "utf8");
const config = JSON.parse(readFileSync(new URL("./stats-config.json", import.meta.url), "utf8"));
const z = () => Array(12).fill(0);
const SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// A small valid pair of data files, with the hand-kept fields that must never move.
function fixture() {
  const life = {
    counted: "23 December 2026",
    sources: { garmin: "2026-12-23", workouts: "2026-12-23", lifts: "2026-12-23", "notion-days": "2026-12-23", books: "2026-12-23", trips: "2026-12-23", github: "2026-12-23" },
    years: {
      2026: {
        months: SHORT, steps: [100, 200, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], stepDays: 2, tenKDays: 0, biggestDay: { steps: 200, month: "February" },
        workouts: { strength: [1, ...z().slice(1)], squash: z(), other: z() }, squashRank: 155, squashRankStart: 220, overHundredYears: 3,
        lifts: [["Deadlift", 85, 100, "kg", "February to April"]],
        foodDays: [5, ...z().slice(1)], weighIns: [4, ...z().slice(1)], books: [["Old Book", "An Author", 4, "May"]], trips: [["Italy", "April", "Bari"]], countriesEver: 35,
      },
      2027: { goals: [["changes merged", 100, "merges"]], squashTarget: 120, newSkills: ["Skiing"] },
    },
  };
  const projects = { site: { name: "This website", count: 1 } };
  const shipped = { counted: "23 December 2026", years: { 2026: { prs: [["2026-12-09", "site", 1, 20]], projects }, 2027: { prs: [], projects, goal: 100 } } };
  return { life, shipped };
}

const src = (name, values, extra = {}) => ({ name, daily: extra.daily, async read() { if (extra.throws) throw extra.throws; return { asOf: extra.asOf ?? null, values, evidence: extra.evidence }; } });
const good = () => [
  src("garmin", { steps: [150, 250, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], stepDays: 3, tenKDays: 1, biggestDay: { steps: 250, month: "February" } }, { daily: true, asOf: "2026-12-23" }),
  src("workouts", { workouts: { strength: [2, ...z().slice(1)], squash: z(), other: z() } }),
  src("notion-days", { foodDays: [6, ...z().slice(1)], weighIns: [5, ...z().slice(1)] }),
  src("books", { books: [["Old Book", "An Author", 4, "May"], ["New Book", "Someone", 5, "June"]] }),
  src("trips", { trips: [["Italy", "April", "Bari"]] }, { evidence: { tripEnds: ["2026-04-20"] } }),
  // Like the real source, only rows dated in the year asked for.
  { name: "github", async read({ year }) { return { asOf: null, values: { prs: [["2026-12-09", "site", 1, 20], ["2026-12-10", "site", 0, 0]].filter((r) => r[0].startsWith(year)) } }; } },  src("lifts", {}), // last, so the positions above stay as the tests use them
];
const run = (o = {}) => { const f = fixture(); return runStats({ ...f, config, sources: good(), env: {}, fetchFn: null, today: "2026-12-24", ...o }); };

test("the writer reproduces both data files exactly, and both pass the allow-list", () => {
  for (const f of ["life.json", "shipped.json"]) assert.equal(format(JSON.parse(real(f))) + "\n", real(f));
  validateLife(JSON.parse(real("life.json"))); validateShipped(JSON.parse(real("shipped.json")));
});

test("garmin: monthly steps, days, 10,000-step days, biggest day, and the latest day read", () => {
  const out = fromDays({ "2026-01-05": 12000, "2026-01-06": 3000, "2026-02-01": 20000, "2026-02-02": 0, "2025-12-31": 999 }, "2026");
  assert.deepEqual(out.values.steps.slice(0, 3), [15000, 20000, 0]);
  assert.equal(out.values.stepDays, 3); assert.equal(out.values.tenKDays, 2);
  assert.deepEqual(out.values.biggestDay, { steps: 20000, month: "February" });
  assert.equal(out.asOf, "2026-02-02");
  assert.throws(() => fromDays({ "2026-01-05": "lots" }, "2026"), SourceError);
  assert.throws(() => fromDays({}, "2026"), SourceError);
});

test("workouts: counts per kind and month, by how the type starts", () => {
  const done = [["2026-01-02", "Gym - club"], ["2026-01-09", "PT-session"], ["2026-01-10", "Home workout "], ["2026-02-03", "Squash"], ["2026-02-04", "Mobility - club "], ["2025-12-30", "Squash"]];
  const { values } = workoutRows(done, { year: "2026", config });
  assert.deepEqual([values.workouts.strength[0], values.workouts.squash[1], values.workouts.other[1], values.workouts.squash[11]], [3, 1, 1, 0]);
});

test("lifts: the heaviest working set from session notes raises only the top weight of lifts already on the page", () => {
  const notes = [
    "Made-up session (~16:47-18:10)",
    "Leg Extension: warm-up 30kg x12; 45kg x12, x12 - new best, up from 42.5kg x12 (Dec 20)",
    "Bench press: 14kg warm-up, then 31kg x10, 8, 8 - up from 27kg x8",
    "Preacher Curl (EZ bar 10kg): 28kg x12 (warm-up), 26kg x12, x7",
    "Leg Curl: 52.5kg x12, 54kg x10 (below 60kg x15 best, Nov 14)",
    "Calf Raise (leg press, straight legs): 300kg x12",
    "Split squat (DB in one hand): bodyweight warm-up, 18kg x8 each leg, then 99kg x12",
    "Deadlift: 120",
  ].join("\n");
  const block = { lifts: [["Leg extension", 42, 44, "kg", "a"], ["Dumbbell bench press", 22, 30, "kg a hand", "b"], ["Preacher curl", 20, 25, "kg", "c"], ["Leg curl", 50, 55, "kg", "d"], ["Leg press", 178, 198, "kg", "e"], ["Split squat", 12, 24, "kg", "f"], ["Deadlift", 80, 100, "kg", "g"]] };
  const { values } = liftNotes([["2026-12-27", notes], ["2025-12-30", "Deadlift: 140kg x5"]], { year: "2026", config, yearBlock: block });
  assert.deepEqual(values.lifts.map((r) => r[2]), [45, 31, 26, 55, 198, 24, 100]);
  assert.deepEqual(values.lifts[0], ["Leg extension", 42, 45, "kg", "a"]); // name, start, unit and "when" untouched
  assert.equal(topSet(" 20kg x12 (warm-up), 25kg x12"), 25);
  assert.equal(topSet(" warm-up 2x12 @ 40kg, 1x12 @ 80kg, working 3x8 @ 100kg"), 100);
  assert.equal(topSet(" warm-up 80kg plates (118kg total) x12; 160kg plates (198kg total) x10"), 198);
  assert.equal(topSet(" 30kg each hand, 3 sets of ~10 reps"), 0); // no reps written against the weight: not read
  assert.equal(topSet(" W 60x12; 100x12"), 0); // no unit: not read
  assert.deepEqual(liftNotes([], { year: "2027", config, yearBlock: {} }).values, {});
});

test("lifts: asks Notion only for the date and the notes", async () => {
  const calls = [];
  const fetchFn = async (url, init) => {
    calls.push(url);
    if (!init?.method) return { ok: true, json: async () => ({ properties: { Date: { id: "dd" }, Notes: { id: "nn" }, "Avg HR": { id: "hr" } } }) };
    return { ok: true, json: async () => ({ results: [{ properties: { Date: { date: { start: "2026-12-22" } }, Notes: { rich_text: [{ plain_text: "Leg Extension: 46kg x10" }] } } }], has_more: false }) };
  };
  const out = await lifts.read({ year: "2026", env: { NOTION_TOKEN: "t", NOTION_WORKOUT_DATABASE_ID: "w" }, fetchFn, config, yearBlock: { lifts: [["Leg extension", 42, 45, "kg", "a"]] } });
  assert.equal(out.values.lifts[0][2], 46);
  assert.ok(calls.filter((u) => u.includes("/query")).every((u) => u.includes("filter_properties=dd") && u.includes("nn") && !u.includes("hr")));
});

test("notion days: asks only for the date and the protein total, counts distinct days, and never carries weights, calories or food text out", async () => {
  const calls = [];
  const page = (date, grams = null) => ({ properties: { Date: { date: { start: date } }, Weight: { number: 81.2345 }, "Total Protein (g)": { number: grams }, "Total Calories (kcal)": { number: 2345 }, Meal: { title: [{ plain_text: "SECRET-LUNCH" }] } } });
  const fetchFn = async (url, init) => {
    calls.push([url, init?.body]);
    if (!init?.method) return { ok: true, json: async () => ({ properties: { Date: { id: "dd" }, Weight: { id: "ww" }, "Total Protein (g)": { id: "pp" }, "Total Calories (kcal)": { id: "cc" } } }) };
    return { ok: true, json: async () => ({ results: [page("2026-03-01", 100), page("2026-03-01T08:00:00", 100), page("2026-03-02", 131), page("2026-03-03"), page("2026-04-01")], has_more: false }) };
  };
  const out = await notionDays.read({ year: "2026", env: { NOTION_TOKEN: "t", NOTION_FOOD_DATABASE_ID: "f", NOTION_WEIGHIN_DATABASE_ID: "w" }, fetchFn, config });
  assert.equal(out.values.foodDays[2], 3);
  // A day without a total is a logged day, but never a day with 0 g.
  assert.equal(out.values.protein.avg[2], 115.5); assert.equal(out.values.protein.days[2], 2);
  assert.equal(out.values.protein.avg[3], 0); assert.equal(out.values.protein.days[3], 0);
  assert.ok(calls.filter(([u]) => u.includes("/query")).every(([u]) => u.includes("filter_properties=dd") && !u.includes("ww") && !u.includes("cc")));
  assert.deepEqual(calls.filter(([u]) => u.includes("/query")).map(([u]) => [u.includes("/f/"), u.includes("pp")]), [[true, true], [false, false]]);
  assert.ok(!JSON.stringify(out).includes("SECRET") && !JSON.stringify(out).includes("81.2") && !JSON.stringify(out).includes("2345"));
});

test("notion days: a missing token fails clearly and without a value", async () => {
  await assert.rejects(notionDays.read({ year: "2026", env: {}, fetchFn: null, config }), /Not set up yet: NOTION_TOKEN/);
});

test("books: finished and rated this year only, in order, with the month", () => {
  const p = (title, status, rating, date) => ({ properties: { Title: { type: "title", title: [{ plain_text: title }] }, Author: { type: "rich_text", rich_text: [{ plain_text: "A" }] }, Rating: { type: "number", number: rating }, Status: { type: "select", select: { name: status } }, "Date Read": { type: "date", date: date ? { start: date } : null } } });
  const { values } = bookPages([p("Later", "Read", 4, "2026-09-02"), p("Earlier", "Read", 5, "2026-05-10"), p("Unrated", "Read", null, "2026-06-01"), p("Reading", "Currently Reading", null, null), p("Last year", "Read", 3, "2025-12-30")], "2026");
  assert.deepEqual(values.books, [["Earlier", "A", 5, "May"], ["Later", "A", 4, "September"]]);
  const tagged = bookPages([p("Lonesome Dove (Lonesome Dove, #1)", "Read", 5, "2026-05-10"), p("New One (Some Series, #2)", "Read", 4, "2026-06-01")], "2026", { books: [["Lonesome Dove", "Larry M. as I wrote it", 5, "May"]] });
  assert.deepEqual(tagged.values.books, [["Lonesome Dove", "Larry M. as I wrote it", 5, "May"], ["New One", "A", 4, "June"]]);
});

test("trips: adds a country once its last visit's month is over, keeps what I wrote, and never shows where I am now", () => {
  const t = (country, last, type = "Visited") => ({ properties: { Name: { type: "title", title: [{ plain_text: country }] }, "Last Visit": { type: "rich_text", rich_text: [{ plain_text: last }] }, Type: { type: "select", select: { name: type } } } });
  const block = { trips: [["Italy", "April", "Bari, then Verona"], ["India", "June", ""]] };
  const pages = [t("Italy", "Apr 2026"), t("Spain", "Aug 2026"), t("Japan", "Dec 2026"), t("Qatar", "Mar 2026", "Transit"), t("Peru", "Jan 2025"), t("Chile", "nonsense"), t("Austria", "Jun 2026")];
  const out = tripPages(pages, { year: "2026", today: "2026-12-24", config, yearBlock: block });
  assert.deepEqual(out.values.trips, [["Italy", "April", "Bari, then Verona"], ["India", "June", ""], ["Austria", "June", ""], ["Spain", "August", ""]]);
  assert.deepEqual(out.evidence.tripEnds, ["2026-08-31", "2026-06-30"]);
  assert.doesNotThrow(() => checkTrips(out.evidence, "2026-12-24"));
  assert.ok(!/\d/.test(JSON.stringify(out.values)));
  assert.deepEqual([monthOf("Aug 2026"), monthOf("September 2026"), monthOf("2026-02"), monthOf("Smarch 2026")], [["2026", 7], ["2026", 8], ["2026", 1], null]);
});

test("github: a change is code unless it only touches docs/ or Markdown, and the order is stable", () => {
  assert.deepEqual(row("2026-12-09", "site", [{ filename: "docs/a.md", additions: 5, deletions: 0 }, { filename: "README.md", additions: 1, deletions: 1 }], "r#1").row, ["2026-12-09", "site", 0, 0]);
  assert.deepEqual(row("2026-12-09", "site", [{ filename: "docs/a.md", additions: 5, deletions: 0 }, { filename: "src/a.js", additions: 3, deletions: 2 }], "r#2").row, ["2026-12-09", "site", 1, 5]);
  const a = { id: "r#10", row: ["2026-12-09", "site", 1, 1] }, b = { id: "r#9", row: ["2026-12-09", "site", 1, 2] }, c = { id: "r#1", row: ["2026-12-01", "site", 1, 3] };
  assert.deepEqual(prRows([a, b, c]).values.prs.map((r) => r[3]), [3, 2, 1]);
});

test("a normal run changes only what the sources own: squash, lift text, projects and 2027 goals stay as written", async () => {
  const before = fixture(), out = await run();
  const y = out.life.years[2026];
  assert.equal(y.squashRank, 155); assert.equal(y.squashRankStart, 220); assert.equal(y.overHundredYears, 3); assert.equal(y.countriesEver, 35);
  assert.deepEqual(y.lifts, before.life.years[2026].lifts);
  assert.deepEqual(out.shipped.years[2026].projects, before.shipped.years[2026].projects);
  assert.deepEqual(out.life.years[2027].goals, before.life.years[2027].goals);
  assert.equal(out.life.years[2027].squashTarget, 120);
  assert.equal(y.stepDays, 3); assert.equal(out.shipped.years[2026].prs.length, 2);
  assert.equal(out.shipped.counted, "24 December 2026");
  assert.equal(out.red, false);
});

test("a source that throws keeps its numbers and its date, the rest update, and one day is not red", async () => {
  const sources = good(); sources[2] = src("notion-days", {}, { throws: new SourceError("Notion answered 401.") });
  const logs = [], out = await run({ sources, log: (l) => logs.push(l) });
  assert.deepEqual(out.life.years[2026].foodDays, fixture().life.years[2026].foodDays);
  assert.equal(out.life.sources["notion-days"], "2026-12-23");
  assert.equal(out.life.years[2026].stepDays, 3);
  assert.equal(out.status["notion-days"].startsWith("failed"), true);
  assert.equal(out.red, false);
  assert.ok(logs.every((l) => /^[a-z-]+: (ok|failed|stale|held)/.test(l)));
});

test("an unexpected error is logged without its message, and two days of failure ends the run red", async () => {
  const sources = good(); sources[3] = src("books", {}, { throws: new Error("secret detail 12345") });
  const logs = [], f = fixture(); f.life.sources.books = "2026-12-22";
  const out = await runStats({ ...f, config, sources, env: {}, fetchFn: null, today: "2026-12-24", log: (l) => logs.push(l) });
  assert.ok(!logs.join("\n").includes("secret"));
  assert.deepEqual(out.life.years[2026].books, f.life.years[2026].books);
  assert.equal(out.red, true); assert.equal(out.stuck, true);
  assert.equal(out.life.counted, "22 December 2026");
});

test("a watch that has not synced since the day before yesterday counts as failed", async () => {
  const sources = good(); sources[0] = src("garmin", { steps: z(), stepDays: 0, tenKDays: 0, biggestDay: { steps: 0, month: "" } }, { daily: true, asOf: "2026-12-21" });
  const out = await run({ sources });
  assert.equal(out.status.garmin.startsWith("stale"), true);
  assert.equal(out.life.years[2026].stepDays, 2);
  assert.notEqual(out.life.years[2026].steps[0], 0);
});

test("a check failure stops the run: unknown key, unowned field, ongoing trip", async () => {
  const f = fixture(); f.life.years[2026].weight = [80];
  await assert.rejects(runStats({ ...f, config, sources: good(), env: {}, fetchFn: null, today: "2026-12-24" }), CheckError);
  const f2 = fixture(); f2.life.years[2026].trips = [["Italy", "April", "Bari 12 April"]];
  await assert.rejects(runStats({ ...f2, config, sources: [], env: {}, fetchFn: null, today: "2026-12-24" }), CheckError);
  const bad = good(); bad[1] = src("workouts", { workouts: fixture().life.years[2026].workouts, squashRank: 1 });
  await assert.rejects(run({ sources: bad }), /does not own/);
  const trip = good(); trip[4] = src("trips", { trips: [] }, { evidence: { tripEnds: ["2026-12-24"] } });
  await assert.rejects(run({ sources: trip }), /has not ended/);
  const unknown = good(); unknown[5] = src("github", { prs: [["2026-12-10", "mystery", 1, 5]] });
  await assert.rejects(run({ sources: unknown }), CheckError);
});

test("a total that goes down is held and ends the run red, unless that source is accepted", async () => {
  const sources = good(); sources[5] = src("github", { prs: [] });
  const held = await run({ sources });
  assert.equal(held.status.github.startsWith("held"), true);
  assert.equal(held.shipped.years[2026].prs.length, 1);
  assert.equal(held.red, true);
  const accepted = await run({ sources, acceptLower: ["github"] });
  assert.equal(accepted.shipped.years[2026].prs.length, 0);
  assert.equal(accepted.red, false);
});

test("only the two data files may change", () => {
  assert.doesNotThrow(() => checkChangedFiles([" M src/data/life.json", " M src/data/shipped.json"]));
  assert.throws(() => checkChangedFiles([" M src/data/life.json", " M src/pages/stats.astro"]), CheckError);
  assert.throws(() => checkChangedFiles(["?? scripts/new.mjs"]), CheckError);
});

test("no weight, food text or place detail reaches the files or the log", async () => {
  const sources = good(); sources[2] = src("notion-days", { foodDays: [6, ...z().slice(1)], weighIns: [5, ...z().slice(1)], weight: [81.5] });
  await assert.rejects(run({ sources }), CheckError);
  const f = fixture(); f.life.years[2026].books = [["Contact me at a@b.com", "x", 5, "May"]];
  await assert.rejects(runStats({ ...f, config, sources: [], env: {}, fetchFn: null, today: "2026-12-24" }), CheckError);
});

test("the footer shows the oldest source date, so a stale source shows", () => {
  const { life } = fixture();
  assert.equal(lastUpdated(life), "23 December 2026");
  life.sources.books = "2026-12-20";
  assert.equal(lastUpdated(life), "20 December 2026");
  assert.equal(lastUpdated({ counted: "1 January 2026" }), "1 January 2026");
  const page = readFileSync(new URL("../src/pages/stats.astro", import.meta.url), "utf8");
  assert.equal(page.match(/Last updated \{updated\}/g).length, 2);
});

test("1 January: 2026 gets a last pass and freezes, a second run leaves it alone, 2027 starts from zero", async () => {
  const first = await run({ today: "2027-01-01", sources: [
    src("garmin", { steps: [150, 250, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], stepDays: 3, tenKDays: 1, biggestDay: { steps: 250, month: "February" } }, { daily: true, asOf: "2026-12-31" }),
    ...good().slice(1)] });
  assert.equal(first.life.years[2026].frozen, true);
  const frozen = structuredClone(first.life.years[2026]);
  const sources2 = good(); sources2[1] = src("workouts", { workouts: { strength: z().fill(9), squash: z(), other: z() } });
  const second = await runStats({ life: first.life, shipped: first.shipped, config, sources: sources2, env: {}, fetchFn: null, today: "2027-01-02" });
  assert.deepEqual(second.life.years[2026], frozen);
  assert.equal(second.life.years[2027].workouts.strength[0], 9);
  const blank = await runStats({ ...fixture(), config, sources: [], env: {}, fetchFn: null, today: "2027-01-01" });
  assert.deepEqual(blank.life.years[2027].workouts.strength, z());
  assert.deepEqual(blank.life.years[2027].foodDays, z());
});

test("31 December: nothing is frozen yet", async () => {
  const out = await run({ today: "2026-12-31" });
  assert.equal(out.life.years[2026].frozen, undefined);
});

test("a year that cannot be finished is not frozen, and tries again the next night", async () => {
  const sources = good(); sources[2] = src("notion-days", {}, { throws: new SourceError("down") });
  const out = await run({ today: "2027-01-01", sources });
  assert.equal(out.life.years[2026].frozen, undefined);
});

test("the 2027 panel reads workouts and food days from the data, not from a fixed zero", () => {
  const page = readFileSync(new URL("../src/pages/stats.astro", import.meta.url), "utf8");
  assert.match(page, /nextYear\[key as string\]/);
  assert.match(page, /food: sum\(G\.foodDays/);
  assert.doesNotMatch(page, /key === "merges" \? next\?\.n \?\? 0 : 0/);
});

test("the 2027 protein goal is 130 g on logged days, beside 200 logged days", () => {
  const { goals } = JSON.parse(readFileSync(new URL("../src/data/life.json", import.meta.url), "utf8")).years["2027"];
  assert.equal(goals.find((g) => g[2] === "protein")[1], 130);
  assert.equal(goals.find((g) => g[2] === "food")[1], 200);
});

test("the CSV reader handles quotes, commas and blank lines", () => {
  assert.deepEqual(parseCsv('a,b\n"x, y","say ""hi"""\n\n'), [["a", "b"], ["x, y", 'say "hi"']]);
});

test("dates: a year sheet's 2-Jan, and Notion's December 28, 2026, read exactly or not at all", () => {
  assert.equal(sheetDay("2-Jan", "2026"), "2026-01-02");
  assert.equal(sheetDay("31-Dec", "2027"), "2027-12-31");
  assert.throws(() => sheetDay("2-Jan"), SourceError); // no year, no guess
  assert.throws(() => sheetDay("31-Feb", "2026"), SourceError);
  assert.equal(titleDay("December 28, 2026"), "2026-12-28");
  assert.equal(titleDay("Dec 28, 2026"), "");
  assert.equal(titleDay("February 30, 2026"), "");
});

test("workouts: reads the year's own sheet, skips blank and future rows, and never counts last year's sheet as this year", async () => {
  const csv = '"Date","Day","Workout type","Intensity"\n"2-Jan","Fri","Gym - club","Low"\n"12-Jan","Mon","Padel","High"\n"","","",""\n"31-Dec","Thu","PT-session","High"\n';
  const asked = [];
  const fetchFn = async (url) => { asked.push(url); return { ok: true, text: async () => csv }; };
  const out = await workouts.read({ year: "2026", today: "2026-12-28", env: { WORKOUT_SHEET_ID_2026: "s26" }, fetchFn, config });
  assert.deepEqual([out.values.workouts.strength[0], out.values.workouts.squash[0], out.values.workouts.strength[11]], [1, 1, 0]);
  assert.equal(out.values.lifts, undefined); // weights come from the Workout Log, never the sheet
  assert.equal(asked.length, 1); assert.ok(asked[0].includes("/s26/") && asked[0].includes("sheet=Chitrak"));
  // Last year's first row copied into this year's sheet: 2 Jan was a Friday in 2026, a Saturday in 2027.
  const copied = '"Date","Day","Workout type"\n"2-Jan","Fri","Gym - club"\n';
  await assert.rejects(workouts.read({ year: "2027", today: "2027-01-05", env: { WORKOUT_SHEET_ID_2027: "s27" }, fetchFn: async () => ({ ok: true, text: async () => copied }), config }), /left over from last year/);
  const future = '"Date","Day","Workout type"\n"2-Jan","Fri","Gym - club"\n';
  assert.equal((await workouts.read({ year: "2027", today: "2027-01-01", env: { WORKOUT_SHEET_ID_2027: "s27" }, fetchFn: async () => ({ ok: true, text: async () => future }), config })).values.workouts.strength[0], 0); // not yet happened, not checked
  assert.throws(() => sheetFor({ WORKOUT_SHEET_ID_2026: "s26" }, "2027"), /WORKOUT_SHEET_ID_2027/);
  assert.deepEqual(sheetFor({ WORKOUT_SHEET_ID: "one" }, "2027"), { id: "one", year: undefined });
});

test("garmin: steps and sleep from the Garmin Log, asking only for the date, steps and sleep", async () => {
  const calls = [];
  const page = (date, steps, sleep) => ({ properties: { Date: { date: { start: date } }, Steps: { number: steps }, "Sleep Hours": { number: sleep }, "Resting HR": { number: 51 } } });
  const fetchFn = async (url, init) => {
    calls.push(url);
    if (!init?.method) return { ok: true, json: async () => ({ properties: { Date: { id: "dd" }, Steps: { id: "st" }, "Sleep Hours": { id: "sl" }, "Resting HR": { id: "hr" } } }) };
    return { ok: true, json: async () => ({ results: [page("2026-01-05", 12000, 7.5), page("2026-01-05", 11000, null), page("2026-01-06", 3000, 6.5), page("2026-02-01", 0, 8), page("2026-02-02", 4000, null)], has_more: false }) };
  };
  const out = await garmin.read({ year: "2026", env: { NOTION_TOKEN: "t", NOTION_GARMIN_DATABASE_ID: "g" }, fetchFn, config });
  assert.deepEqual(out.values.steps.slice(0, 2), [15000, 4000]);
  assert.equal(out.values.stepDays, 3); assert.equal(out.values.tenKDays, 1);
  assert.deepEqual([out.values.sleep.avg[0], out.values.sleep.nights[0], out.values.sleep.sevenPlus[0], out.values.sleep.nights[1]], [7, 2, 1, 1]);
  assert.equal(out.asOf, "2026-02-02");
  const q = calls.filter((u) => u.includes("/query"));
  assert.ok(q.length && q.every((u) => u.includes("filter_properties=dd") && u.includes("st") && u.includes("sl") && !u.includes("hr")));
  assert.throws(() => sleepOf({ "2026-01-01": 30 }, "2026"), SourceError);
  assert.deepEqual(sleepOf({ "2026-01-01": 0.2, "2026-01-02": 7.5 }, "2026").nights[0], 1); // a watch that was off is not a night
});

test("notion days: weigh-ins counted from the page title, without asking for the weight", async () => {
  const calls = [];
  const fetchFn = async (url, init) => {
    calls.push([url, init?.body]);
    if (!init?.method) return { ok: true, json: async () => ({ properties: { Date: { id: "dd" }, "Weight (kg)": { id: "ww" }, "Total Protein (g)": { id: "pp" } } }) };
    if (url.includes("/w/")) return { ok: true, json: async () => ({ results: ["December 28, 2026", "December 28, 2026", "December 25, 2026", "July 1, 2026", "rubbish"].map((t) => ({ properties: { Date: { title: [{ plain_text: t }] }, "Weight (kg)": { number: 101.7 } } })), has_more: false }) };
    return { ok: true, json: async () => ({ results: [], has_more: false }) };
  };
  const out = await notionDays.read({ year: "2026", env: { NOTION_TOKEN: "t", NOTION_FOOD_DATABASE_ID: "f", NOTION_WEIGHIN_DATABASE_ID: "w" }, fetchFn, config });
  assert.equal(out.values.weighIns[11], 2); assert.equal(out.values.weighIns[6], 1);
  const weigh = calls.find(([u]) => u.includes("/w/query"));
  assert.ok(weigh[0].includes("filter_properties=dd") && !weigh[0].includes("ww") && weigh[1].includes(", 2026"));
  assert.ok(!JSON.stringify(out).includes("101.7"));
});

test("year switch: last year's watch data up to 31 December is fresh enough to close the year, even days later", async () => {
  const f = fixture();
  const sources = good(); sources[0] = { name: "garmin", daily: true, async read({ year }) { return { asOf: year === "2026" ? "2026-12-31" : "2027-01-04", values: { steps: [150, 250, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], stepDays: 3, tenKDays: 1, biggestDay: { steps: 250, month: "February" } } }; } };
  const out = await runStats({ ...f, config, sources, env: {}, fetchFn: null, today: "2027-01-05" });
  assert.equal(out.life.years[2026].frozen, true);
});
