// Days with a food entry, the average protein on those days, and mornings on the scale, from two Notion logs.
// Only the date column and the food log's protein total are requested: weights, calories and food text are never downloaded.
import { SourceError, titleDay, zeros } from "../util.mjs";
import { need, rows, dateOf, textOf } from "../notion.mjs";

// The logged days of one list in one year, as Map(day -> number in `extra`, or null when it is empty or not asked for).
async function daysOf(token, db, column, year, fetchFn, extra) {
  const filter = { and: [{ property: column, date: { on_or_after: `${year}-01-01` } }, { property: column, date: { on_or_before: `${year}-12-31` } }] };
  const days = new Map();
  for (const p of await rows(token, db, extra ? [column, extra] : [column], fetchFn, filter)) {
    const d = dateOf(p, column), n = extra ? p.properties?.[extra]?.number ?? null : null;
    if (d.startsWith(`${year}-`)) days.set(d, n === null ? days.get(d) ?? null : Math.max(n, days.get(d) ?? 0)); // a day entered twice counts once
  }
  return days;
}
// Mornings on the scale when the log keeps the day in the page title ("December 28, 2026") instead of a date column.
// Only the title is requested, so the weight itself is never downloaded.
async function titleDaysOf(token, db, column, year, fetchFn) {
  const days = new Map();
  for (const p of await rows(token, db, [column], fetchFn, { property: column, title: { ends_with: `, ${year}` } })) {
    const d = titleDay(textOf(p, column));
    if (d.startsWith(`${year}-`)) days.set(d, null);
  }
  return days;
}
const month = (d) => +d.slice(5, 7) - 1;
const perMonth = (days) => { const out = zeros(); for (const d of days.keys()) out[month(d)]++; return out; };

// The plain average over the days that have a total. Half-logged days count as they are, days without a total are left out.
function average(days) {
  const total = zeros(), count = zeros();
  for (const [d, n] of days) if (n !== null) { total[month(d)] += n; count[month(d)]++; }
  return { avg: total.map((t, i) => (count[i] ? Math.round((t / count[i]) * 10) / 10 : 0)), days: count };
}

export default {
  name: "notion-days",
  async read({ year, env, fetchFn, config }) {
    const [token, food, weigh] = need(env, "NOTION_TOKEN", "NOTION_FOOD_DATABASE_ID", "NOTION_WEIGHIN_DATABASE_ID");
    const eaten = await daysOf(token, food, config.food.dateColumn, year, fetchFn, config.food.proteinColumn);
    const foodDays = perMonth(eaten), protein = average(eaten);
    const w = config.weighIns;
    const weighIns = perMonth(await (w.dateInTitle ? titleDaysOf : daysOf)(token, weigh, w.dateColumn, year, fetchFn));
    if (foodDays.some((n) => n > 31) || weighIns.some((n) => n > 31)) throw new SourceError("A month has more than 31 days logged.");
    return { asOf: null, values: { foodDays, protein, weighIns } };
  },
};
