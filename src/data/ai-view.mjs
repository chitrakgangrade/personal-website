// Turns src/data/ai.json into what the "Working with AI" section shows. Plain JS so the tests can run it directly.
const MON = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const SH = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const sum = (a) => a.reduce((s, x) => s + x, 0);
// "Tokens" = in + out + cache writes. Cache reads run many times bigger, so they stay out of the headline.
const mine = (c) => c.input + c.output + c.cacheWrite;
const parts = (iso) => iso.split("-").map(Number);
const nameOf = (iso) => { const [, m, d] = parts(iso); return `${d} ${MON[m - 1]}`; };
const plus = (iso, n) => { const [y, m, d] = parts(iso); return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10); };

export const shortNum = (n) => (n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : n >= 1e3 ? `${Math.round(n / 1e3)}k` : String(n));

/** @param {{ since?: string | null, counted?: string | null, days?: Record<string, any> } | null | undefined} ai */
export function aiView(ai) {
  const stored = ai?.days ?? {};
  if (!Object.keys(stored).length || !ai?.since || !ai?.counted) return null;
  const rows = [];
  for (let d = ai.since; d <= ai.counted; d = plus(d, 1)) {
    const x = stored[d];
    rows.push({ date: d, me: x ? mine(x.me) : 0, team: x ? mine(x.team) : 0, cache: x ? x.me.cacheRead + x.team.cacheRead : 0 });
  }
  const totals = rows.map((r) => r.me + r.team);
  const all = sum(totals), teamAll = sum(rows.map((r) => r.team));
  const busy = rows[totals.indexOf(Math.max(...totals))];
  const labels = rows.map((r, i) => {
    const [, m, d] = parts(r.date);
    return i === 0 || d === 1 ? `${d} ${SH[m - 1]}` : [8, 15, 22].includes(d) ? String(d) : "";
  });
  const tips = rows.map((r) => (r.me + r.team ? `${nameOf(r.date)}: ${shortNum(r.me + r.team)} tokens (${shortNum(r.me)} me, ${shortNum(r.team)} team)` : `${nameOf(r.date)}: nothing counted`));
  const months = [];
  for (const r of rows) {
    const key = r.date.slice(0, 7);
    let m = months.find((x) => x.key === key);
    if (!m) months.push((m = { key, name: MON[parts(r.date)[1] - 1], me: 0, team: 0, cache: 0, days: 0 }));
    m.me += r.me; m.team += r.team; m.cache += r.cache; m.days += 1;
  }
  return {
    since: nameOf(ai.since), counted: nameOf(ai.counted), rows, labels, tips,
    me: rows.map((r) => r.me), team: rows.map((r) => r.team),
    facts: { total: all, share: all ? Math.round((teamAll / all) * 100) : 0, busy: totals.length ? Math.max(...totals) : 0, busyDay: nameOf(busy.date), days: rows.length },
    months: months.filter((m) => m.me + m.team + m.cache > 0),
  };
}
