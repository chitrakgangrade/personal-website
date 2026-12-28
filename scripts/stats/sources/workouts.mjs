// Workouts and the weights on each lift, from the shared workout sheet (read as CSV, through the sheet's own "anyone with the link can view").
// The sheet id is never in this repo: it opens the whole sheet, notes included.
import { SourceError, parseCsv, table, sheetDay, zeros } from "../util.mjs";
import { need } from "../notion.mjs";

async function tab(id, name, fetchFn) {
  const res = await fetchFn(`https://docs.google.com/spreadsheets/d/${encodeURIComponent(id)}/gviz/tq?tqx=out:csv&sheet=${encodeURIComponent(name)}`);
  if (!res.ok) throw new SourceError(`Google Sheets answered ${res.status}. Check WORKOUT_SHEET_ID and that the link can view it.`);
  return parseCsv(await res.text());
}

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
    const w = config.workouts, l = config.lifts;
    // Rows without a date are notes or totals. A row dated after today hasn't happened yet.
    const done = table(await tab(id, w.tab, fetchFn), [w.dateColumn, w.typeColumn])
      .filter((r) => r[w.dateColumn]).map((r) => [sheetDay(r[w.dateColumn], short), r[w.typeColumn]])
      .filter(([d]) => !today || d <= today);
    // Lifts only when the sheet has a lifts tab. Without one the weights on the page stay as I saved them.
    const lifts = !l ? [] : table(await tab(id, l.tab, fetchFn), [l.dateColumn, l.liftColumn, l.weightColumn]).map((r) => [sheetDay(r[l.dateColumn], short), r[l.liftColumn], Number(r[l.weightColumn].replace(",", "."))]);
    return fromRows(done, lifts, { year, config, yearBlock: l ? yearBlock : null });
  },
};

// done: [[date, type]], lifts: [[date, lift name, weight]]
export function fromRows(done, lifts, { year, config, yearBlock }) {
  // A kind matches the whole type, or its start when the config says "match": "start" ("Gym - club" is Gym).
  const w = config.workouts, is = (t, s) => (w.match === "start" ? t.toLowerCase().trim().startsWith(s.toLowerCase()) : t.toLowerCase().trim() === s.toLowerCase());
  const kind = (t) => (w.strength.some((s) => is(t, s)) ? "strength" : w.squash.some((s) => is(t, s)) ? "squash" : "other");
  const workouts = { strength: zeros(), squash: zeros(), other: zeros() };
  for (const [d, t] of done) if (d.startsWith(`${year}-`)) workouts[kind(t)][+d.slice(5, 7) - 1]++;
  const values = { workouts };

  // Only the two weights change, and only for lifts already on the page. The name, unit and "when" text stay as I wrote them.
  if (yearBlock?.lifts) {
    for (const lift of lifts) if (!Number.isFinite(lift[2]) || lift[2] <= 0 || lift[2] > 1000) throw new SourceError("A lift weight in the sheet could not be read.");
    values.lifts = yearBlock.lifts.map((row) => {
      const mine = lifts.filter(([d, n]) => d.startsWith(`${year}-`) && n.toLowerCase() === String(row[0]).toLowerCase());
      if (!mine.length) return row;
      const first = mine.map((m) => m[0]).sort()[0];
      const from = Math.max(...mine.filter((m) => m[0] === first).map((m) => m[2]));
      return [row[0], from, Math.max(...mine.map((m) => m[2])), ...row.slice(3)];
    });
  }
  return { asOf: null, values };
}
