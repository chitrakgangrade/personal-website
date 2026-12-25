// Countries visited this year, from Travel History in Notion. A trip counts only once it has ended: no end date, or an end date today or later, and it stays out.
import { MONTHS } from "../util.mjs";
import { need, rows, dateOf, textOf } from "../notion.mjs";

export default {
  name: "trips",
  async read({ year, today, env, fetchFn, config }) {
    const [token, db] = need(env, "NOTION_TOKEN", "NOTION_TRAVEL_DATABASE_ID");
    const c = config.trips;
    return fromPages(await rows(token, db, [c.countryColumn, c.startColumn, c.endColumn, c.whereColumn], fetchFn), { year, today, config });
  },
};

export function fromPages(pages, { year, today, config }) {
  const c = config.trips, out = [], tripEnds = [];
  for (const p of pages) {
    const country = textOf(p, c.countryColumn), start = dateOf(p, c.startColumn), end = dateOf(p, c.endColumn);
    if (!country || !start.startsWith(`${year}-`) || !end || end >= today) continue;
    tripEnds.push(end);
    const where = textOf(p, c.whereColumn), month = MONTHS[+start.slice(5, 7) - 1];
    const seen = out.find((t) => t[0] === country);
    if (!seen) out.push([country, month, where, start]);
    else if (where && !seen[2].includes(where)) seen[2] = seen[2] ? `${seen[2]}, ${where}` : where;
  }
  // The start date is only used to put trips in order, then dropped: exact dates never reach the page.
  const trips = out.sort((a, b) => a[3].localeCompare(b[3])).map(([c1, m, w]) => [c1, m, w]);
  return { asOf: null, values: { trips }, evidence: { tripEnds } };
}
