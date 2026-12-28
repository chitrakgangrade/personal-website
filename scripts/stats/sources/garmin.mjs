// Steps and sleep, from the Garmin Log in Notion that the Garmin sync fills every morning. It never logs in to Garmin.
// Only the date, steps and sleep hours are requested: heart rate, calories and notes never leave Notion.
import { SourceError, isDay, monthName, zeros } from "../util.mjs";
import { need, rows, dateOf } from "../notion.mjs";

export default {
  name: "garmin",
  daily: true, // a watch that hasn't synced since yesterday counts as failed
  async read({ year, env, fetchFn, config }) {
    const [token, db] = need(env, "NOTION_TOKEN", "NOTION_GARMIN_DATABASE_ID");
    const c = config.garmin;
    const filter = { and: [{ property: c.dateColumn, date: { on_or_after: `${year}-01-01` } }, { property: c.dateColumn, date: { on_or_before: `${year}-12-31` } }] };
    const steps = {}, sleep = {};
    for (const p of await rows(token, db, [c.dateColumn, c.stepsColumn, c.sleepColumn], fetchFn, filter)) {
      const d = dateOf(p, c.dateColumn), n = p.properties?.[c.stepsColumn]?.number, h = p.properties?.[c.sleepColumn]?.number;
      if (!d.startsWith(`${year}-`)) continue;
      steps[d] = Math.max(steps[d] ?? 0, Number.isFinite(n) ? Math.round(n) : 0); // a day synced twice counts once
      if (Number.isFinite(h) && h > 0) sleep[d] = Math.max(sleep[d] ?? 0, h);
    }
    const out = fromDays(steps, year);
    return { ...out, values: { ...out.values, sleep: sleepOf(sleep, year) } };
  },
};

// Under this many hours is a watch that was off, not a night: left out, as I left one out of January by hand.
const MIN_NIGHT = 2;

// nights: { "2026-12-22": 7.4, ... }. Hours a night, nights recorded and nights of 7 hours or more, per month.
export function sleepOf(nights, year) {
  const total = zeros(), count = zeros(), sevenPlus = zeros();
  for (const [d, h] of Object.entries(nights)) {
    if (!isDay(d) || !d.startsWith(`${year}-`)) continue;
    if (!(h > 0 && h <= 24)) throw new SourceError("A night's sleep in the Garmin Log is not a number of hours.");
    if (h < MIN_NIGHT) continue; // the watch was off or barely on: not a night recorded
    const m = +d.slice(5, 7) - 1;
    total[m] += h; count[m]++; if (h >= 7) sevenPlus[m]++;
  }
  return { avg: total.map((t, i) => (count[i] ? Math.round((t / count[i]) * 100) / 100 : 0)), nights: count, sevenPlus };
}

// days: { "2026-12-22": 8123, ... }. A day with 0 steps is a day the watch was off, and is left out.
export function fromDays(days, year) {
  const entries = Object.entries(days ?? {});
  if (!entries.length) throw new SourceError("No days for this year in the steps yet.");
  for (const [d, n] of entries) if (!isDay(d) || !Number.isInteger(n) || n < 0 || n > 200000) throw new SourceError("A day in the steps is not a date and a step count.");
  const mine = entries.filter(([d]) => d.startsWith(`${year}-`) && days[d] > 0);
  const steps = zeros();
  for (const [d, n] of mine) steps[+d.slice(5, 7) - 1] += n;
  const best = mine.reduce((b, e) => (!b || e[1] > b[1] ? e : b), null);
  return {
    asOf: entries.map(([d]) => d).sort().at(-1),
    values: {
      steps, stepDays: mine.length, tenKDays: mine.filter(([, n]) => n >= 10000).length,
      biggestDay: { steps: best?.[1] ?? 0, month: best ? monthName(best[0]) : "" },
    },
  };
}
