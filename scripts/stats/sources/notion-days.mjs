// Days with a food entry and mornings on the scale, from two Notion logs. Only the date column is requested: weights and food text are never downloaded.
import { SourceError, zeros } from "../util.mjs";
import { need, rows, dateOf } from "../notion.mjs";

async function perMonth(token, db, column, year, fetchFn) {
  const filter = { and: [{ property: column, date: { on_or_after: `${year}-01-01` } }, { property: column, date: { on_or_before: `${year}-12-31` } }] };
  const days = new Set((await rows(token, db, [column], fetchFn, filter)).map((p) => dateOf(p, column)).filter((d) => d.startsWith(`${year}-`)));
  const out = zeros();
  for (const d of days) out[+d.slice(5, 7) - 1]++;
  return out;
}

export default {
  name: "notion-days",
  async read({ year, env, fetchFn, config }) {
    const [token, food, weigh] = need(env, "NOTION_TOKEN", "NOTION_FOOD_DATABASE_ID", "NOTION_WEIGHIN_DATABASE_ID");
    const foodDays = await perMonth(token, food, config.food.dateColumn, year, fetchFn);
    const weighIns = await perMonth(token, weigh, config.weighIns.dateColumn, year, fetchFn);
    if (foodDays.some((n) => n > 31) || weighIns.some((n) => n > 31)) throw new SourceError("A month has more than 31 days logged.");
    return { asOf: null, values: { foodDays, weighIns } };
  },
};
