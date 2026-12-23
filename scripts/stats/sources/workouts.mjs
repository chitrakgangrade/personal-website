// Workouts and the weights on each lift, from the shared workout sheet (read as CSV, through the sheet's own "anyone with the link can view").
import { SourceError, parseCsv, table, sheetDay, zeros } from "../util.mjs";
import { need } from "../notion.mjs";

async function tab(id, name, fetchFn) {
  const res = await fetchFn(`https://docs.google.com/spreadsheets/d/${encodeURIComponent(id)}/gviz/tq?tqx=out:csv&sheet=${encodeURIComponent(name)}`);
  if (!res.ok) throw new SourceError(`Google Sheets answered ${res.status}. Check WORKOUT_SHEET_ID and that the link can view it.`);
  return parseCsv(await res.text());
}

export default {
  name: "workouts",
  async read({ year, today, env, fetchFn, config, yearBlock }) {
    const [id] = need(env, "WORKOUT_SHEET_ID");
    const w = config.workouts, l = config.lifts;
    const done = table(await tab(id, w.tab, fetchFn), [w.dateColumn, w.typeColumn]).map((r) => [sheetDay(r[w.dateColumn]), r[w.typeColumn]]);
    const lifts = table(await tab(id, l.tab, fetchFn), [l.dateColumn, l.liftColumn, l.weightColumn]).map((r) => [sheetDay(r[l.dateColumn]), r[l.liftColumn], Number(r[l.weightColumn].replace(",", "."))]);
    return fromRows(done, lifts, { year, config, yearBlock });
  },
};

// done: [[date, type]], lifts: [[date, lift name, weight]]
export function fromRows(done, lifts, { year, config, yearBlock }) {
  const w = config.workouts, kind = (t) => (w.strength.some((s) => s.toLowerCase() === t.toLowerCase()) ? "strength" : w.squash.some((s) => s.toLowerCase() === t.toLowerCase()) ? "squash" : "other");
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
