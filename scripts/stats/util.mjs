// Small helpers shared by the nightly stats job and the stats page: dates, the file writer, a CSV reader and the safe error type.
export const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export const TIMEZONE = "Europe/Amsterdam";

// An error whose message is safe to print in a public log: it never holds a value read from a source.
export class SourceError extends Error {}
// Something that must stop the whole run with nothing written.
export class CheckError extends Error {}

// Today's date in the time zone I live in, as YYYY-MM-DD.
export const todayIn = (now = new Date()) => new Intl.DateTimeFormat("en-CA", { timeZone: TIMEZONE, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
export const dayOf = (iso) => todayIn(new Date(iso));

export const addDays = (iso, n) => new Date(Date.parse(`${iso}T12:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
// A real calendar day: 2026-02-31 is not one, though Date.parse would roll it over.
export const isDay = (s) => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(`${s}T12:00:00Z`)) && new Date(`${s}T12:00:00Z`).toISOString().slice(0, 10) === s;
export const monthName = (iso) => MONTHS[+iso.slice(5, 7) - 1];
export const longDate = (iso) => `${+iso.slice(8, 10)} ${monthName(iso)} ${iso.slice(0, 4)}`;

// The footer on the stats page: the oldest of the dates the sources were last read, so a stale source shows.
// Falls back to the plain "counted" text when no source has a date yet.
export function lastUpdated(life) {
  const dates = Object.values(life.sources ?? {}).filter(isDay).sort();
  return dates.length ? longDate(dates[0]) : life.counted;
}

// Writes JSON the way the data files are already laid out: one space per level, lists of plain values on one line.
export function format(v, depth = 0) {
  const pad = " ".repeat(depth + 1), end = " ".repeat(depth);
  if (Array.isArray(v)) {
    if (!v.length) return "[]";
    if (v.every((x) => x === null || typeof x !== "object")) return `[${v.map((x) => JSON.stringify(x)).join(", ")}]`;
    return `[\n${v.map((x) => pad + format(x, depth + 1)).join(",\n")}\n${end}]`;
  }
  if (v && typeof v === "object") return !Object.keys(v).length ? "{}" : `{\n${Object.entries(v).map(([k, x]) => `${pad}${JSON.stringify(k)}: ${format(x, depth + 1)}`).join(",\n")}\n${end}}`;
  return JSON.stringify(v);
}

// Reads CSV text into rows of cells. Handles quoted cells with commas, quotes and new lines.
export function parseCsv(text) {
  const rows = [];
  let row = [], cell = "", quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") { row.push(cell); cell = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(cell); cell = ""; rows.push(row); row = [];
    } else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.filter((r) => r.some((x) => x.trim()));
}

// A table with a header row, as a list of {heading: cell}. A missing heading is an error, so a renamed column never miscounts quietly.
export function table(rows, headings) {
  const head = (rows[0] ?? []).map((h) => h.trim().toLowerCase());
  const at = headings.map((h) => head.indexOf(h.toLowerCase()));
  const missing = headings.filter((_, i) => at[i] < 0);
  if (missing.length) throw new SourceError(`The sheet has no column called ${missing.map((m) => `"${m}"`).join(", ")}. Check scripts/stats-config.json.`);
  return rows.slice(1).map((r) => Object.fromEntries(headings.map((h, i) => [h, (r[at[i]] ?? "").trim()])));
}

// A date from a sheet: 2026-12-23, 23/12/2026 or 23-12-2026, or 23-Dec when the sheet is for one year and `year` is given.
// Anything else is an error, never a guess.
export function sheetDay(s, year) {
  const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(s), eu = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(s);
  const short = year && /^(\d{1,2})[ -]([A-Za-z]{3})$/.exec(s), mon = short ? MONTHS.findIndex((m) => m.slice(0, 3).toLowerCase() === short[2].toLowerCase()) + 1 : 0;
  const [y, m, d] = iso ? [iso[1], iso[2], iso[3]] : eu ? [eu[3], eu[2], eu[1]] : mon ? [String(year), String(mon), short[1]] : [];
  const out = y && `${y}-${m.padStart(2, "0")}-${d.padStart(2, "0")}`;
  if (!out || !isDay(out)) throw new SourceError("A date in the sheet could not be read.");
  return out;
}

// A date written out in a page title, as Notion shows it: "December 28, 2026". Anything else is "".
export function titleDay(s) {
  const t = /^([A-Z][a-z]+) (\d{1,2}), (\d{4})$/.exec(String(s).trim()), m = t ? MONTHS.indexOf(t[1]) + 1 : 0;
  const out = m ? `${t[3]}-${String(m).padStart(2, "0")}-${t[2].padStart(2, "0")}` : "";
  return isDay(out) ? out : "";
}

export const sum = (a) => a.reduce((s, x) => s + x, 0);
export const zeros = () => Array(12).fill(0);
