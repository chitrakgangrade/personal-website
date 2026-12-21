// Sums for the stats page, from src/data/shipped.json. Each change is [merged date, project key, 1 if it changed code else 0, lines of code added plus removed].
import shipped from "./shipped.json";

type Row = [string, string, number, number];
type Year = { prs: Row[]; projects: Record<string, { name: string; count: number }>; goal?: number };
export const data = shipped.years as unknown as Record<string, Year>;
export const years = Object.keys(data);
export const latest = [...years].reverse().find((y) => data[y].prs.length) ?? years[0];

export const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export const fmt = (n: number) => n.toLocaleString("en-GB");
export const day = (iso: string) => { const d = new Date(iso + "T12:00:00Z"); return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`; };
export const times = (n: number, one: string, many: string) => `${fmt(n)} ${n === 1 ? one : many}`;

// The same dot letters as the board on the front page. Each digit is five columns of seven dots.
const DIGITS = ["3E5149453E", "00427F4000", "4261514946", "2141454B31", "1814127F10", "2745454539", "3C4A494930", "0171090503", "3649494936", "064949291E"];
export const board = (n: number) => {
  const cols = [...String(n)].flatMap((d, i) => [...(i ? [0] : []), ...DIGITS[+d].match(/../g)!.map((h) => parseInt(h, 16))]);
  return `<svg viewBox="0 0 ${cols.length} 7" role="img" aria-label="${n}">${cols.map((c, x) => [0, 1, 2, 3, 4, 5, 6].map((y) => `<circle cx="${x + 0.5}" cy="${y + 0.5}" r=".42"${c >> y & 1 ? "" : ' class="off"'}/>`).join("")).join("")}</svg>`;
};

export const sum = (y: string) => {
  const { prs, projects, goal } = data[y];
  const n = prs.length, code = prs.filter((p) => p[2]).length, lines = prs.reduce((s, p) => s + p[3], 0);
  const projectCount = Object.entries(projects).reduce((s, [k, v]) => s + (k === "paper" ? v.count : 1), 0);

  // Busiest day and busiest month.
  const tally = (key: (p: Row) => string) => prs.reduce((m, p) => m.set(key(p), (m.get(key(p)) ?? 0) + 1), new Map<string, number>());
  const best = [...tally((p) => p[0])].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0];
  const month = [...tally((p) => p[0].slice(5, 7))].sort((a, b) => b[1] - a[1])[0];

  // One column per week, weeks starting on Monday, covering the whole year.
  const start = new Date(Date.UTC(+y, 0, 1)); start.setUTCDate(start.getUTCDate() - ((start.getUTCDay() + 6) % 7));
  const weeks: { from: string; code: number; notes: number; month?: string }[] = [];
  for (const d = new Date(start); d.getUTCFullYear() <= +y; d.setUTCDate(d.getUTCDate() + 7)) {
    const from = d.toISOString().slice(0, 10), to = new Date(d.getTime() + 6 * 864e5).toISOString().slice(0, 10);
    const inWeek = prs.filter((p) => p[0] >= from && p[0] <= to);
    const first = [...Array(7)].map((_, i) => new Date(d.getTime() + i * 864e5)).find((x) => x.getUTCDate() === 1 && x.getUTCFullYear() === +y);
    weeks.push({ from, code: inWeek.filter((p) => p[2]).length, notes: inWeek.filter((p) => !p[2]).length, month: first ? MONTHS[first.getUTCMonth()] : undefined });
  }
  const peak = Math.max(1, ...weeks.map((w) => w.code + w.notes));

  // The busiest month, day by day, when it holds most of the year.
  const zoom = month && month[1] > n / 2 ? (() => {
    const m = +month[0], len = new Date(Date.UTC(+y, m, 0)).getUTCDate();
    const days = [...Array(len)].map((_, i) => { const iso = `${y}-${month[0]}-${String(i + 1).padStart(2, "0")}`, mine = prs.filter((p) => p[0] === iso); return { iso, code: mine.filter((p) => p[2]).length, notes: mine.filter((p) => !p[2]).length }; });
    return { name: MONTHS[m - 1], days, peak: Math.max(1, ...days.map((d) => d.code + d.notes)) };
  })() : null;

  // Projects, busiest first.
  const rows = Object.entries(projects).map(([k, v]) => {
    const mine = prs.filter((p) => p[1] === k);
    return { name: v.name, code: mine.filter((p) => p[2]).length, notes: mine.filter((p) => !p[2]).length, lines: mine.reduce((s, p) => s + p[3], 0) };
  }).sort((a, b) => b.code + b.notes - (a.code + a.notes) || b.lines - a.lines);
  const most = Math.max(1, ...rows.map((r) => r.code + r.notes));

  // The running total. When one month holds most of the year, it goes day by day through that month,
  // starting from what came before; otherwise week by week through the year. Nothing is drawn past the counted date.
  const [cd, cm, cy] = String(shipped.counted ?? "").split(" ");
  const counted = cy ? `${cy}-${String(MONTHS.indexOf(cm) + 1).padStart(2, "0")}-${cd.padStart(2, "0")}` : `${y}-12-31`;
  const spans = zoom
    ? zoom.days.map((d) => ({ from: d.iso, to: d.iso, label: String(+d.iso.slice(8)) }))
    : weeks.map((w) => ({ from: w.from, to: new Date(Date.parse(w.from) + 6 * 864e5).toISOString().slice(0, 10), label: w.month?.slice(0, 3) ?? "" }));
  const before = prs.filter((p) => p[0] < spans[0].from);
  let c = before.filter((p) => p[2]).length, t = before.length;
  const steps = spans.map((s) => {
    const mine = prs.filter((p) => p[0] >= s.from && p[0] <= s.to);
    c += mine.filter((p) => p[2]).length; t += mine.length;
    return { ...s, added: mine.length, code: c, total: t, future: s.from > counted };
  });
  const lanes = Object.entries(projects).map(([k, v]) => {
    const mine = prs.filter((p) => p[1] === k);
    return {
      name: v.name, count: mine.length, before: mine.filter((p) => p[0] < spans[0].from).length,
      spans: spans.map((s) => { const m = mine.filter((p) => p[0] >= s.from && p[0] <= s.to); return { code: m.filter((p) => p[2]).length, notes: m.filter((p) => !p[2]).length }; }),
    };
  }).filter((l) => l.count).sort((a, b) => b.count - a.count);
  const climb = { zoom: zoom?.name ?? null, before: before.length, beforeMonths: [...new Set(before.map((p) => MONTHS[+p[0].slice(5, 7) - 1]))], steps, lanes };

  return { n, code, notes: n - code, lines, projectCount, best, month, weeks, peak, zoom, rows, most, goal, climb, dots: prs.map((p) => (p[2] ? "c" : "n")) };
};
export const all = Object.fromEntries(years.map((y) => [y, sum(y)]));
