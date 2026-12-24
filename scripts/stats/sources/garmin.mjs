// Steps. Reads daily-steps.json (date and steps only) from the private repo the Garmin sync pushes to. It never logs in to Garmin.
import { SourceError, isDay, monthName, zeros } from "../util.mjs";
import { need } from "../notion.mjs";

export default {
  name: "garmin",
  daily: true, // a watch that hasn't synced since yesterday counts as failed
  async read({ year, env, fetchFn, config }) {
    const [repo, token] = need(env, "GARMIN_DATA_REPO", "GARMIN_TOKEN");
    const res = await fetchFn(`https://api.github.com/repos/${repo}/contents/${config.garmin?.path ?? "daily-steps.json"}`, {
      headers: { Authorization: `Bearer ${token}`, Accept: "application/vnd.github.raw+json", "X-GitHub-Api-Version": "2022-11-28" },
    });
    if (!res.ok) throw new SourceError(`GitHub answered ${res.status} for the steps file. Check GARMIN_DATA_REPO and GARMIN_TOKEN.`);
    let days;
    try { days = await res.json(); } catch { throw new SourceError("The steps file is not JSON."); }
    return fromDays(days, year);
  },
};

// days: { "2026-12-22": 8123, ... }
export function fromDays(days, year) {
  const entries = Object.entries(days ?? {});
  if (!entries.length) throw new SourceError("The steps file is empty.");
  for (const [d, n] of entries) if (!isDay(d) || !Number.isInteger(n) || n < 0 || n > 200000) throw new SourceError("The steps file has an entry that is not a date and a step count.");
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
