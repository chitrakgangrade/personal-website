// Workouts by month and kind, from the shared workout sheet (read as CSV, through the sheet's own "anyone with the link can view").
// The sheet id is never in this repo: it opens the whole sheet, notes included.
import { SourceError, parseCsv, table, sheetDay, zeros } from "../util.mjs";
import { need } from "../notion.mjs";

async function tab(id, name, fetchFn) {
  const res = await fetchFn(`https://docs.google.com/spreadsheets/d/${encodeURIComponent(id)}/gviz/tq?tqx=out:csv&sheet=${encodeURIComponent(name)}`);
  if (!res.ok) throw new SourceError(`Google Sheets answered ${res.status}. Check WORKOUT_SHEET_ID and that the link can view it.`);
  return parseCsv(await res.text());
}

const weekday = (d) => ["sun", "mon", "tue", "wed", "thu", "fri", "sat"][new Date(`${d}T12:00:00Z`).getUTCDay()];

// The sheet for a year: WORKOUT_SHEET_ID_2027 when there is one sheet a year, else WORKOUT_SHEET_ID.
// Dates without a year ("2-Jan") are read only from a sheet named for its year, so last year's sheet is never counted as this year.
export function sheetFor(env, year) {
  const own = env[`WORKOUT_SHEET_ID_${year}`];
  if (own) return { id: own, year };
  if (!env.WORKOUT_SHEET_ID && Object.keys(env).some((k) => /^WORKOUT_SHEET_ID_\d{4}$/.test(k))) throw new SourceError(`Not set up yet: WORKOUT_SHEET_ID_${year}. See the README.`);
  return { id: need(env, "WORKOUT_SHEET_ID")[0], year: undefined };
}

export default {
  name: "workouts",
  async read({ year, today, env, fetchFn, config, yearBlock }) {
    const { id, year: short } = sheetFor(env, year);
    const w = config.workouts;
    // Rows without a date are notes or totals. A row dated after today hasn't happened yet.
    const done = table(await tab(id, w.tab, fetchFn), [w.dateColumn, w.typeColumn, ...(w.dayColumn ? [w.dayColumn] : [])])
      .filter((r) => r[w.dateColumn]).map((r) => [sheetDay(r[w.dateColumn], short), r[w.typeColumn], w.dayColumn ? r[w.dayColumn] : ""])
      .filter(([d]) => !today || d <= today);
    // A weekday that doesn't fit its date is a row copied from last year's sheet, or a typo: stop rather than miscount.
    for (const [d, , day] of done) if (day && day.slice(0, 3).toLowerCase() !== weekday(d)) throw new SourceError("A row's weekday doesn't match its date. Is it left over from last year's sheet?");
    return fromRows(done, { year, config });
  },
};

// done: [[date, type]]. The weights on lifts come from the Workout Log in Notion (lifts.mjs), not from the sheet.
export function fromRows(done, { year, config }) {
  // A kind matches the whole type, or its start when the config says "match": "start" ("Gym - club" is Gym).
  const w = config.workouts, is = (t, s) => (w.match === "start" ? t.toLowerCase().trim().startsWith(s.toLowerCase()) : t.toLowerCase().trim() === s.toLowerCase());
  const kind = (t) => (w.strength.some((s) => is(t, s)) ? "strength" : w.squash.some((s) => is(t, s)) ? "squash" : "other");
  const workouts = { strength: zeros(), squash: zeros(), other: zeros() };
  for (const [d, t] of done) if (d.startsWith(`${year}-`)) workouts[kind(t)][+d.slice(5, 7) - 1]++;
  return { asOf: null, values: { workouts } };
}
