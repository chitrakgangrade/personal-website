// Countries visited this year, from Travel History in Notion: one row per country, with its last visit as text ("Aug 2026").
// A country is added once its last visit is in this year and that month is over, so the page never shows where I am now.
// Trips already on the page stay exactly as I wrote them (places, months, countries the log leaves out), and none is removed.
// Only the country, the last visit and the type are requested.
import { MONTHS } from "../util.mjs";
import { need, rows, textOf } from "../notion.mjs";

export default {
  name: "trips",
  async read({ year, today, env, fetchFn, config, yearBlock }) {
    const [token, db] = need(env, "NOTION_TOKEN", "NOTION_TRAVEL_DATABASE_ID");
    const c = config.trips;
    return fromHistory(await rows(token, db, [c.countryColumn, c.lastColumn, c.typeColumn], fetchFn), { year, today, config, yearBlock });
  },
};

// "Aug 2026", "August 2026" or "2026-08" as [year, month index], else null.
export function monthOf(s) {
  const t = String(s ?? "").trim(), iso = /^(\d{4})-(\d{2})$/.exec(t), word = /^([A-Za-z]{3,9})\.? (\d{4})$/.exec(t);
  if (iso && +iso[2] >= 1 && +iso[2] <= 12) return [iso[1], +iso[2] - 1];
  const m = word ? MONTHS.findIndex((n) => n.toLowerCase().startsWith(word[1].toLowerCase().slice(0, 3))) : -1;
  return m >= 0 ? [word[2], m] : null;
}

export function fromHistory(pages, { year, today, config, yearBlock }) {
  const c = config.trips, trips = (yearBlock?.trips ?? []).map((t) => [...t]), tripEnds = [];
  const added = [];
  for (const p of pages) {
    const country = textOf(p, c.countryColumn).trim(), when = monthOf(textOf(p, c.lastColumn));
    if (!country || !when || when[0] !== year || (c.skipTypes ?? []).includes(textOf(p, c.typeColumn))) continue;
    const end = `${year}-${String(when[1] + 1).padStart(2, "0")}-${String(new Date(Date.UTC(+year, when[1] + 1, 0)).getUTCDate()).padStart(2, "0")}`;
    if (end >= today || trips.some((t) => t[0] === country)) continue; // the month isn't over yet, or it's already on the page
    tripEnds.push(end);
    added.push([country, MONTHS[when[1]], "", when[1]]);
  }
  // New countries go in month order after the ones I wrote, which are already in order.
  for (const [country, month, where] of added.sort((a, b) => a[3] - b[3])) trips.push([country, month, where]);
  return { asOf: null, values: { trips }, evidence: { tripEnds } };
}
