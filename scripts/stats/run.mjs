// One night's run, on data held in memory: read each source, merge only the fields it owns, apply the failure rule and the checks.
// Nothing here touches the disk or the network except through the sources it is given, so tests run it on fixtures.
import { CheckError, SourceError, addDays, longDate, zeros } from "./util.mjs";
import { SOURCE_NAMES, checkTrips, totalsOf, lower, validateLife, validateShipped } from "./checks.mjs";

// The fields each source may write, and nothing else. Squash ranking, "when" text on lifts, projects and 2027 goals are never in this list.
export const OWNED = {
  garmin: ["steps", "stepDays", "tenKDays", "biggestDay", "sleep"],
  workouts: ["workouts"],
  lifts: ["lifts"],
  "notion-days": ["foodDays", "protein", "weighIns"],
  books: ["books"],
  trips: ["trips"],
  github: ["prs"],
};
const SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const blankYear = () => ({
  months: SHORT, steps: zeros(), stepDays: 0, tenKDays: 0, biggestDay: { steps: 0, month: "" },
  workouts: { strength: zeros(), squash: zeros(), other: zeros() }, foodDays: zeros(), protein: { avg: zeros(), days: zeros() }, weighIns: zeros(), books: [], trips: [],
});

function apply(life, shipped, year, name, values) {
  for (const k of Object.keys(values)) if (!OWNED[name].includes(k)) throw new CheckError(`${name}: wrote a field it does not own ("${k}")`);
  if (name === "github") shipped.years[year].prs = values.prs;
  else Object.assign(life.years[year], values);
}

export async function runStats({ life, shipped, config, sources, env, fetchFn, today, acceptLower = [], log = () => {} }) {
  life = structuredClone(life); shipped = structuredClone(shipped);
  const cur = today.slice(0, 4), prev = String(+cur - 1);
  life.years[cur] ??= {};
  for (const [k, v] of Object.entries(blankYear())) life.years[cur][k] ??= v; // a new year starts counting from zero
  shipped.years[cur] ??= { prs: [], projects: structuredClone(shipped.years[prev]?.projects ?? {}) };
  life.sources ??= {};

  // On the first run of a new year the old year gets one last pass, then freezes. A frozen year is never written again.
  const passes = [];
  if (life.years[prev]?.months && !life.years[prev].frozen) passes.push({ year: prev, final: true });
  passes.push({ year: cur, final: false });

  const status = {}; // for the current year only
  let held = false;
  for (const { year, final } of passes) {
    let allOk = true;
    for (const src of sources) {
      const say = (s) => { log(`${final ? `${year} ` : ""}${src.name}: ${s}`); if (!final) status[src.name] = s; };
      let r;
      try {
        r = await src.read({ year, today, env, fetchFn, config, yearBlock: life.years[year] });
      } catch (e) {
        if (e instanceof CheckError) throw e;
        allOk = false; say(e instanceof SourceError ? `failed, old numbers kept (${e.message})` : "failed, old numbers kept"); continue;
      }
      const asOf = r.asOf ?? today;
      // A closed year's last day is 31 December, so that is as fresh as its data can be.
      const fresh = final ? [addDays(today, -1), `${year}-12-31`].sort()[0] : addDays(today, -1);
      if (src.daily && asOf < fresh) { allOk = false; say("stale, old numbers kept"); continue; }
      checkTrips(r.evidence, today);

      const trial = { life: structuredClone(life), shipped: structuredClone(shipped) };
      apply(trial.life, trial.shipped, year, src.name, r.values);
      const before = totalsOf(src.name, life, shipped, year), after = totalsOf(src.name, trial.life, trial.shipped, year);
      if (lower(before, after) && !acceptLower.includes(src.name) && !acceptLower.includes("all")) {
        allOk = false; held = true; say("held, a total went down, old numbers kept"); continue;
      }
      life = trial.life; shipped = trial.shipped;
      if (!final) {
        life.sources[src.name] = asOf;
        if (src.name === "github") shipped.counted = longDate(today);
      }
      say("ok");
    }
    if (final && allOk) life.years[year].frozen = true;
  }

  // The footer shows the oldest date, so a stuck source shows. Two days old, or never read, ends the run red.
  const dates = SOURCE_NAMES.map((n) => life.sources[n]);
  if (dates.every(Boolean)) life.counted = longDate([...dates].sort()[0]);
  const stuck = dates.some((d) => !d || d <= addDays(today, -2));
  validateLife(life); validateShipped(shipped);
  return { life, shipped, status, red: held || stuck, held, stuck };
}
